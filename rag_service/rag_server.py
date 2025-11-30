from fastapi import FastAPI
from pydantic import BaseModel
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
import uvicorn

app = FastAPI()
model = SentenceTransformer('all-MiniLM-L6-v2')

KB = [
    {"id":"faq1","text":"Our product ships in 3-5 business days."},
    {"id":"faq2","text":"You can reset your password with the 'Forgot password' link."},
    {"id":"faq3","text":"Support hours are 9am-5pm Monday to Friday."},
    {"id":"policy1","text":"Refunds are available within 30 days with receipt."}
]

texts = [x['text'] for x in KB]
emb = model.encode(texts, convert_to_numpy=True)
d = emb.shape[1]
index = faiss.IndexFlatL2(d)
index.add(emb)

class Query(BaseModel):
    q: str
    topK: int = 3

@app.post("/query")
def query(q: Query):
    qv = model.encode([q.q])
    D, I = index.search(qv, q.topK)
    res = []
    for idx in I[0]:
        if idx >= 0:
            res.append(KB[idx])
    return {"snippets": res}

if __name__ == '__main__':
    uvicorn.run(app, host='0.0.0.0', port=8000)
