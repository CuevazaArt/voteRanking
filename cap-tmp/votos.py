import os,sys,random,json,datetime as d
sys.path.insert(0,".")
from voteranking_indexer.chains import ChainVote
from voteranking_indexer.memo import VoteMemo
def vote(tx,wallet,c,at,amount=1,ranking="",community=""):
    w=int(d.datetime.fromisoformat(at).timestamp())
    return ChainVote("xrpl-testnet",tx,w//4,w,wallet,VoteMemo(community,ranking,c,move=False,version=0),amount,0)
from voteranking_indexer.config import Settings
from voteranking_indexer.__main__ import open_store
aqui=sys.argv[1]; s=Settings.from_env(); st=open_store(s, json.load(open(f"{aqui}/catalogo.json")))
random.seed(7); cat=json.load(open(f"{aqui}/catalogo.json")); n=0
temas=["fauna","fruits","astronomy","desserts","flora","chemistry","traditional-cooking"]
for r in cat["rankings"]:
    cs=r.get("candidates") or temas
    ordena=cs[:]; random.shuffle(ordena)
    pesos=[len(cs)*2-i*1.6 for i in range(len(cs))]
    for w in range(random.randint(24,60)):
        n+=1; c=random.choices(ordena,pesos)[0]
        t=d.datetime(2026,12,2,tzinfo=d.timezone.utc)+d.timedelta(minutes=random.randint(0,21*1440))
        v=vote(f"{n:064X}",f"rMuestra{w:027d}",c,t.isoformat(),amount=1,ranking=r["slug"],community=r["community"])
        assert st.record_vote(v) is not False
print(n)
