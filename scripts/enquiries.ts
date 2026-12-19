// Operator-only bridge for a trusted first-party export. Only the local API
// can persist data, apply suppressions and queue a draft. No inbox access.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { itemSchema, refusesContact, type Item } from "../src/intent.ts";
import { extract } from "../src/contacts.ts";
import { fresh } from "../src/freshness.ts";

const header = ["submission_id","submitted_at","request","reply_channel","reply_to","reply_consent"];
const timestamp = z.iso.datetime({offset:true});
const csvRow = (values:string[]) => values.map(v=>'"'+v.replaceAll('"','""')+'"').join(",");

// An email or number in free text must never determine the reply channel.
export function prepareEnquiries(raw:string, synthetic=false) {
  if (Buffer.byteLength(raw)>600000) throw Error("Export too large");
  const data:string[][] = parse(raw,{bom:true,skip_empty_lines:true,max_record_size:9000});
  const fields=data.shift();
  if (!fields || JSON.stringify(fields)!==JSON.stringify(header) || data.length>200)
    throw Error("Unexpected header or more than 200 rows");
  const skipped={noPermission:0,expired:0,invalid:0,otherContacts:0,duplicate:0,conflicting:0};
  // Examine the whole export before accepting a positive row. Conflicting
  // versions of one response cannot be resolved from the order of a CSV.
  const rows=new Map<string,string>();
  const conflicts=new Set<string>();
  const refused=new Set<string>();
  for(const row of data){
    const [id,,request,,to,consent]=row;
    const signature=JSON.stringify(row);
    if(rows.has(id) && rows.get(id)!==signature) conflicts.add(id);
    rows.set(id,signature);
    if(consent!=="yes" || refusesContact(request)) refused.add(to.trim().toLowerCase());
  }
  const ids=new Set<string>();
  const items: Item[]=[];
  for(const [id,date,request,via,to,consent] of data) {
    if(conflicts.has(id)){skipped.conflicting++;continue;}
    if(refused.has(to.trim().toLowerCase())) {skipped.noPermission++; continue;}
    if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || !timestamp.safeParse(date).success ||
        !["Email","WhatsApp"].includes(via) || request.trim().length<4 ||
        (!synthetic && /\bsynthetic\b|\.invalid\b/i.test(request+" "+to))) {skipped.invalid++;continue;}
    const ref=via==="Email" ? to.toLowerCase() : to;
    const text=request.trim()+"\nRequested reply via "+via+": "+ref;
    const parsed=itemSchema.safeParse({text,published:date,synthetic,externalId:"form-"+id});
    if(!parsed.success){skipped.invalid++;continue;}
    if(!fresh("owned",parsed.data)){skipped.expired++;continue;}
    const contacts=extract(text);
    if(contacts.length!==1 || contacts[0].channel!==via || contacts[0].ref!==ref) {
      skipped.otherContacts++;continue;
    }
    if(ids.has(id)){skipped.duplicate++;continue;}
    ids.add(id);
    items.push(parsed.data);
  }
  const csv=[csvRow(["externalId","published","text","synthetic"]),
    ...items.map(x=>csvRow([x.externalId!,x.published!,x.text,String(x.synthetic)]))].join("\n");
  if (Buffer.byteLength(csv)>600000) throw Error("Batch too large");
  return {csv,report:{submitted:data.length,eligibleForImport:items.length,skipped}};
}

async function main(){
  const file=new URL("../secrets/website-enquiries.csv",import.meta.url);
  const {csv,report}=prepareEnquiries(await readFile(file,"utf8"));
  console.log(JSON.stringify(report));
  if(!report.eligibleForImport || process.argv.length!==3 || process.argv[2]!=="--apply") return;
  const response=await fetch("http://127.0.0.1:4317/api/action",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(60000),
    headers:{"Content-Type":"application/json","X-ETC":"1"},
    body:JSON.stringify({action:"import",source:"owned",csv}),
  });
  if(!response.ok) throw Error("Could not import");
  const {duplicates,candidates,qualified}=await response.json();
  console.log(JSON.stringify({duplicates,candidates,qualified}));
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(()=>{console.error("Unable to process the local enquiry export. Check the template, date formats and dashboard availability.");process.exitCode=1;});
}
