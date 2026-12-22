import pandas as pd, numpy as np, json, sys
B=sys.argv[1]; OUT=sys.argv[2]
NAMES=dict(AGO="Angola",BDI="Burundi",BEN="Benin",BFA="Burkina Faso",BWA="Botswana",CAF="Central African Republic",CIV="Côte d'Ivoire",
CMR="Cameroon",COD="DR Congo",COG="Congo",COM="Comoros",CPV="Cabo Verde",DJI="Djibouti",DZA="Algeria",EGY="Egypt",ERI="Eritrea",
ESH="Western Sahara",ETH="Ethiopia",GAB="Gabon",GHA="Ghana",GIN="Guinea",GMB="Gambia",GNB="Guinea-Bissau",GNQ="Equatorial Guinea",
KEN="Kenya",LBR="Liberia",LBY="Libya",LSO="Lesotho",MAR="Morocco",MDG="Madagascar",MLI="Mali",MOZ="Mozambique",MRT="Mauritania",
MUS="Mauritius",MWI="Malawi",NAM="Namibia",NER="Niger",NGA="Nigeria",RWA="Rwanda",SDN="Sudan",SEN="Senegal",SLE="Sierra Leone",
SOM="Somalia",SSD="South Sudan",STP="Sao Tome and Principe",SWZ="Eswatini",SYC="Seychelles",TCD="Chad",TGO="Togo",TUN="Tunisia",
TZA="Tanzania",UGA="Uganda",ZAF="South Africa",ZMB="Zambia",ZWE="Zimbabwe")
M49={}
YRS=list(range(1961,2025))
def pack(df,fields,dec):
    out={}
    for iso,g in df.groupby('iso'):
        g=g.set_index('year').reindex(YRS); s={}
        for f in fields:
            v=g[f].to_numpy(dtype=float)
            s[f]=[None if np.isnan(x) else (round(x,dec.get(f,0)) if dec.get(f,0) else int(round(x))) for x in v]
        out[iso]=s
    return out
f=pd.read_stata(B+'FAO_rice_Africa_panel.dta',convert_categoricals=False)
f['iso']=f.iso3.replace({'ETP':'ETH','SDF':'SDN'})
for r in f.itertuples():
    if r.iso3 not in('ETP','SDF'): M49[r.iso3]=int(r.m49)
f['imp']=f.Qimputed0.astype(float)
f[['A','Q']]=f[['A','Q']].astype(float)
FLAG={'A':1,'E':2,'I':3,'X':4,'M':5}
f['fq']=f.flagQ.map(FLAG).astype(float)
f=f.rename(columns=dict(rice_kcal='kc',tot_kcal='tk',rice_prot='rp',tot_prot='tp',rice_kg='kg'))
# food balances give rice as paddy from 2010: convert to milled equivalent
f.loc[f.year>=2010,'kg']*=0.667
ff=['A','Q','M','X','MV','XV','N','kc','tk','rp','tp','kg','imp','fq']
f.loc[f.imp==1,['A','Q']]=np.nan  # no FAOSTAT production record
fao=pack(f,ff,dict(kc=2,tk=2,rp=2,tp=2,kg=2,Q=2,M=2,X=2))
reg={r.iso:r.region for r in f.itertuples() if r.iso3 not in('ETP','SDF')}
reg['SDN']='Northern Africa'
u=pd.read_stata(B+'USDA_rice_Africa_panel.dta',convert_categoricals=False)
u=u[~((u.iso3=='DJI')&(u.year>2013))]  # PSD stops reporting Djibouti after 2013
u['iso']=u.iso3.replace({'SDF':'SDN'});OUTSIDE=set(u.iso[u.outside_totals==1]); u['rec']=u.flag_Qrecon.astype(float)
usda=pack(u,['A','Q','Pm','M','X','N','DC','MR','rec'],dict(MR=4))
meta=dict(years=YRS,kappa=0.67,flags={'1':'official','2':'estimated','3':'imputed','4':'international organisation','5':'missing'},
 units=[dict(iso=k,name=NAMES[k],m49=M49[k],region=reg[k],fao=k in fao,usda=k in usda,**({'usda_out':True} if k in OUTSIDE else {})) for k in sorted(fao)],
 notes=dict(fao="FAOSTAT QCL (rice, paddy), TCL item 30 (rice, milled equivalent), OA population, FBS/FBSH; downloaded 19 Dec 2026. 57 statistical units: Ethiopia PDR (1961-92) is spliced into Ethiopia and former Sudan (1961-2011) into Sudan. Ethiopia 1993-2006 and South Sudan 2012-14 have no FAOSTAT production record: production and ratios are left missing for the country, and count as zero in regional totals. Food balances from 2010: release of 21 Dec 2026; their rice food supply is published as paddy and is shown here in milled equivalent (x 0.667).",
 usda="USDA FAS PSD Online (Rice, Milled) with World Bank WDI population. 40 countries. Sudan, Malawi, Zambia, Rwanda and Eswatini end in 2013 and are shown as countries but left out of the totals (35 countries). Sudan is the former Sudan, with the population of South Sudan included. Reunion excluded. Paddy = milled/0.67 where PSD reports milled output only (Madagascar 1961, Eswatini 1980). Djibouti ends in 2013."))
json.dump(dict(meta=meta,fao=fao,usda=usda),open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
open(OUT.replace('.json','.js'),'w').write('window.RICE_DATA='+open(OUT).read())
