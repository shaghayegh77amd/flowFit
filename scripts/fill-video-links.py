import json, pathlib, re
root=pathlib.Path(__file__).resolve().parents[1]
p=root/'data/seed-catalog.json'
d=json.loads(p.read_text())
verified={
'Barbell Squat':'https://www.youtube.com/watch?v=8060FZiT5TA',
'Goblet Squat':'https://www.youtube.com/watch?v=7-80HiXX1K8',
'Leg Press':'https://www.youtube.com/watch?v=oujca3_Shgw',
'Romanian Deadlift':'https://www.youtube.com/watch?v=3VXmecChYYM',
'Barbell Bench Press':'https://www.youtube.com/watch?v=lWFknlOTbyM',
'Lat Pulldown':'https://www.youtube.com/watch?v=SALxEARiMkw',
'Seated Cable Row':'https://www.youtube.com/watch?v=vwHG9Jfu4sw',
'Plank':'https://www.youtube.com/watch?v=kSNboUqHmhU',
}
for row in d['exercises']:
 if row['name_en'] in verified: row['video_url']=verified[row['name_en']]
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
js_path=root/'demo/preview.js'
s=js_path.read_text()
for name,link in verified.items():
 # replacement scoped to object with matching English exercise label (seed fixtures)
 pat=r"(en:'"+re.escape(name)+r"'.{0,200}?video:)'(?:[^']*)'"
 s,n=re.subn(pat,lambda m:m.group(1)+"'"+link+"'",s,count=2,flags=re.S)
 print(name,':',n,'demo replacements')
js_path.write_text(s)
print('Seed exercises with links:',sum(bool(x.get('video_url')) for x in d['exercises']))
