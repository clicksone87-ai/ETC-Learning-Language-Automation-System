"""Execute only one inspected pure helper in a disposable, offline container."""
import ast
import sys
import zipfile
from pathlib import Path
from types import SimpleNamespace as Obj

i=int(sys.argv[1])
name=['extract_post_id','_extract_post_text','__extract_content','strip','clean_data'][i]
def sources():
    if i==0:
        yield Path('/probe/source').read_bytes()
    else:
        with zipfile.ZipFile('/probe/source') as src:
            for file in src.infolist():
                if file.filename.endswith('.py') and file.file_size < 1000000:
                    yield src.read(file)
f=next(f for source in sources() for f in ast.walk(ast.parse(source))
       if isinstance(f,ast.FunctionDef) and f.name==name)
f.decorator_list=[]
f.returns=None
scope={'By':Obj(TAG_NAME='p'),'REMOVE_KEYS':set()}
exec(compile(ast.Module(body=[f],type_ignores=[]),'<offline fixture>','exec'),scope)
helper=scope[name]
text='I need English for work'
if i==0:
    assert helper(Obj(live_data={},data_ft={'top_level_post_id':'fixture'}))['post_id']=='fixture'
elif i==1:
    block=Obj(find_all=lambda tag:[Obj(text=text)])
    post=Obj(find_all=lambda attrs:[block] if attrs=={'data-testid':'post_message'} else [])
    assert helper(post)==text
    assert helper(Obj(find_all=lambda **kwargs:[]))==''
elif i==2:
    post=Obj(find_elements=lambda by,tag:[Obj(get_attribute=lambda prop:text)])
    assert helper(post)==text
    assert helper(text)==''
elif i==3:
    assert helper(text+'! #DEMO')==text
elif i==4:
    assert helper({'message':text,'__moduleFixture':1})=={'message':text}
print('SYNTHETIC helper probe passed',i,name)
