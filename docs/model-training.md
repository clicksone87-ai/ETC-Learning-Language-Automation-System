# Company-controlled model

The implemented CPU model selects a tone for a verified message. It is a nearest-centroid classifier written in TypeScript, with no downloaded weights. Vectors contain a need category, channel, language and service. Prediction uses the angle to each class centroid. Output selects standard or warm wording. No foundation model was trained. Calling an external provider does not create a company model.

## Workflow

1. Review a draft. Use the local example API action for the reviewed draft. Choose preferred tone, quality and a non-identifying permission basis. Approval for training is independent of communication approval.
2. Exportable features are limited to the controlled labels. Free text, contact details, names, raw posts, message bodies and permission notes are excluded from the training vector. An approved draft, explicit permission and quality of at least four are required. Synthetic provenance is kept in the review table.
3. Create a named dataset. Rows are deduplicated by a feature and tone digest, then assigned by digest order within each class. Three of every five go to train, one to validation and one to test. This is a snapshot of example membership. Deleting the underlying record cascades to its example and membership, so reissue the snapshot after erasure.
4. When locally authorized, enable training and submit the train API action. Each class needs at least five eligible examples. Check job logs, checkpoint, held-out results and baseline before manual deployment. The registry stores the artifact in PostgreSQL. Training completion never activates a model.
5. For offline experimentation, download the dataset into models/dataset.json and run the following command. The training container has no network. Its JSON export does not auto-import into the registry.

```powershell
docker compose --env-file .env.local --profile training run --rm --build training
```

A separate smoke script uses synthetic fixtures and a temporary directory. A successful fixture test establishes mechanics only. No production dataset was built.

## Generative phase

A possible small generative base is [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct). The model card declares Apache-2.0. Verify the exact revision, tokenizer, license file, attribution, permitted training corpus and converted weights before distribution. No weights or derivative datasets were fetched. The [Transformers](https://github.com/huggingface/transformers), [PEFT](https://github.com/huggingface/peft) and [TRL](https://github.com/huggingface/trl) code repositories report Apache-2.0 separately from model licenses.

[LoRA](https://huggingface.co/docs/peft/main/en/conceptual_guides/lora) adapts small trainable matrices while leaving base parameters fixed. QLoRA also quantizes the frozen base to lower memory demands, adding kernel and hardware constraints. Test simple classification and retrieval first. Only fine-tune embeddings with reviewed same-person and distinct-person pairs across languages. Do not deploy a generative model until licensed corrections, held-out service tests, hardware and safety review are available. No NVIDIA device was verified. GPU training, Unsloth, large model serving and generative fine-tuning are deferred.

For inference, compare [llama.cpp](https://github.com/ggml-org/llama.cpp) for quantized CPU generation, [ONNX Runtime](https://github.com/microsoft/onnxruntime) for exported small classifiers, [Candle](https://github.com/huggingface/candle) for Rust integration and [vLLM](https://github.com/vllm-project/vllm) for higher-throughput serving. None is required by the deployed tone selector.
