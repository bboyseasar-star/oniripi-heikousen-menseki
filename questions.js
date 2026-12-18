'use strict';
window.bank={
title:'平行線と面積',
topics:['高さはどこ？','底辺と平行線','等積な三角形','中点と面積','共通部分を引く'],
make(type,seed) {
  const v=seed%10, odd=v%2, variant=seed%5;
  let state=(seed+1)*18731+type*27;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const shuffle=values=>{
    const t=[...values];
    for(let i=t.length-1;i>0;i--){
      let j=Math.floor(random()*(i+1));[t[i],t[j]]=[t[j],t[i]];
    }
    return t;
  };
  const [a,b,c,d,e,f,h,k,m]=shuffle(["ABCDEFGHK","PQRSTUVWX","DEFGHJKLM"][seed%3]);
  const pts={}, layers=[[],[],[],[],[],[]], joined=new Set();
  const pt=(s,x,y,dx,dy)=>{pts[s]=[x,y,dx,dy]};
  const layout=(s,coords,cx=260,cy=180,deg=0,flip=1)=>{
    // Horizontal parallels stay exact under a half-turn.
    const co=deg===180?-1:1,si=0;
    [...s].forEach((ch,i)=>{
      const [x,y,u,w]=coords[i];
      pt(ch,cx+x*co*flip-y*si,cy+x*si*flip+y*co,u*co*flip-w*si,u*si*flip+w*co)
    });
  };
  const xy=s=>pts[s].slice(0,2).join(',');
  const tap=(g,value)=>g==null?'':` data-g="${g}" data-v="${value}"`;
  const path=(i,cmd,style='')=>layers[i].push(`<path d="${cmd}" ${style}/>`);
  const line=(s,g,value=s)=>{
    const id=[...s].sort().join('');
    const cmd='M'+xy(s[0])+'L'+xy(s[1]);
    if(!joined.has(id))path(0,cmd);
    joined.add(id);
    if(g!=null)path(2,cmd,`class="edge-hit" stroke="transparent" stroke-width="22"`+tap(g,value));
  };
  const tri=(s,g)=>{
    for(let j=0;j<3;j++)line(s[j]+s[(j+1)%3]);
    if(g!=null)path(1,'M'+[...s].map(xy).join('L')+'Z','class="area-hit" stroke="none" fill="transparent"'+tap(g,'△'+s));
  };
  const mark=(s,n=1)=>{
    const [x,y]=pts[s[0]],[u,w]=pts[s[1]],r=Math.hypot(x-u,y-w);
    for(let j=0;j<n;j++){
      const p=.5+6*(j-(n-1)/2)/r,tx=x+(u-x)*p,ty=y+(w-y)*p,dx=(w-y)*8/r,dy=(x-u)*8/r;
      path(3,`M${tx-dx},${ty-dy}L${tx+dx},${ty+dy}`,'stroke="#b65824" pointer-events="none"')
    }
  };
    const finish=(prompt,groups,hints,explanation)=>{
    for(const [s,[x,y,dx,dy]] of Object.entries(pts)){
      const i=groups.findIndex(z=>z.options?.includes(s));
      layers[4].push(`<circle cx="${x}" cy="${y}" r="4" fill="#123652" stroke="none" pointer-events="none"/><text x="${x+dx}" y="${y+dy+7}" text-anchor="middle" fill="#14334d" stroke="none" font-size="23" font-weight="700" pointer-events="none">${s}</text>`);
      if(i>=0)layers[5].push(`<circle cx="${x+dx*.65}" cy="${y+dy*.65}" r="24" class="area-hit" fill="transparent" stroke="none"${tap(i,s)}/>`)
    }
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 360" fill="none" stroke="#127b7b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><style>.edge-hit.is-selected{stroke:#1176ee;stroke-width:9;stroke-dasharray:14 6}.area-hit.is-selected{fill:#1681f33d;stroke:#1265bc;stroke-width:3;stroke-dasharray:6 4}</style>${layers.flat().join('')}</svg>`;
    return {prompt,groups,hints,explanation,svg,signature:type+'-'+v,seed,type,version:1};
  };
  const group=(label,options,answer,max=1)=>({label,options:shuffle(options),answer:Array.isArray(answer)?answer:[answer],...(max?{max}:{})});
  const triLabels=ts=>ts.map(t=>'△'+t);

  const ab=a+b,cd=c+d,ac=a+c,bd=b+d;
  function arrow(s){
    const [x,y]=pts[s[0]],[p,q]=pts[s[1]],u=(x+p)/2,w=(y+q)/2;
    path(3,`M${u-5},${w-7}l9,7 -9,7`,'stroke="#b65824" pointer-events="none"')
  }
  function twice(s){
    const [[x,y],[i,j],[u,w]]=[...s].map(l=>pts[l]);
    return Math.abs((i-x)*(w-y)-(j-y)*(u-x))
  }
  const orient=odd?180:0,flip=variant%2?-1:1;
  if(type<2){
    const extent=[167,92,188,139,104][variant],run=[-82,-122,-45,-59,-98][variant],height=[91,115,88,107,99][variant];
    layout(a+b+c+d+e,[[-146,height,-15,20],[119,height,15,20],[run,-height,-14,-18],[extent,-height,16,-18],[-188,-12-variant*8,-21,-6]],260,180,orient,flip);
    const original=ab+c,target=ab+d,wrong=ab+e;
    tri(original);tri(target,type===0?0:null);
    if(type===0)tri(wrong,0);else delete pts[e];
    line(cd);arrow(ab);arrow(cd);
    if(type===0){
      if(twice(original)!==twice(target)||twice(original)===twice(wrong))throw Error('面積の生成条件');
      return finish(`${ab}∥${cd} です。△${original} と面積が等しい三角形を選ぼう。`,
      [group('面積が等しい三角形',triLabels([target,wrong]),'△'+target)],
      ['候補の三角形に共通の辺に注目しよう。','平行線の間隔はどこで測っても同じだよ。'],
      '底辺 '+ab+' が共通で、'+c+' と '+d+' は '+ab+' に平行な直線上にある。高さが等しいので △'+original+' と △'+target+' は等積。'+(extent>119?'垂線の足が辺の外にあっても高さは変わらない。':''))
    }
    const edges=[ab,ac,bd];
    edges.forEach(s=>line(s,0));
    return finish(`△${original} と △${target} が等積になる理由を、共通の底辺と平行な２直線で示そう。`,
    [group('共通の底辺',edges,ab),group('高さが等しい根拠',[ab+'∥'+cd,ac+'∥'+bd,a+d+'∥'+b+c],ab+'∥'+cd)],
    ['２つの三角形に両方とも含まれる辺はどれかな？','残りの頂点を通る直線と、底辺との関係を調べよう。'],
    '共通の底辺は '+ab+'。'+ab+'∥'+cd+' なので、２つの頂点から底辺までの距離が等しく、面積も等しい。')
  }
  if(type<4){
    const width=[145,128,136,152,120][variant],shift=[38,49,23,31,55][variant],ht=[97,107,89,84,116][variant];
    layout(a+b+c+d+m,[[-width-shift,ht,-16,18],[width-shift,ht,16,18],[width+shift,-ht,16,-18],[-width+shift,-ht,-16,-18],[-shift,ht,0,23]],260,180,orient,flip);
    tri(ab+c);tri(cd+a);line(m+c);line(m+d);mark(a+m);mark(m+b);
    const given='平行四辺形 '+a+b+c+d+' で、'+m+' は辺 '+ab+' の中点です。';
    const small=[a+m+d,b+m+c,a+m+c],big=[ab+c,a+c+d,m+c+d];
    if(type===2){
      const original=(odd?small:big)[variant%3],others=[...small,...big].filter(s=>s!==original);
      [...others].sort((x,y)=>twice(y)-twice(x)).forEach(s=>tri(s,0));
      const targets=others.filter(s=>twice(s)===twice(original));
      if(targets.length!==2)throw Error('等積条件');
      return finish(given+' △'+original+' と面積が等しいものを候補からすべて選ぼう。',
        [group('等積な三角形',triLabels(others),triLabels(targets),0)],
        ['底辺を平行四辺形の辺の上にとってみよう。','高さが同じ三角形で、底辺が１辺分か半分かを比べよう。'],
        '高さはすべて平行な２辺の間隔。'+triLabels(small).join('、')+' は底辺が半分なので全体の４分の１。'+triLabels(big).join('、')+' は全体の半分。')
    }
    const n=5+(seed*7)%23,part=small[variant%3],full=a+b+c+d;
    const reason='底辺は半分、高さは同じ';
    return finish(given+(odd?` △${part} の面積が ${n} cm² のとき、平行四辺形 ${full}`:` 平行四辺形 ${full} の面積が ${4*n} cm² のとき、△${part}`)+' の面積を求め、理由も選ぼう。',
      [{label:'面積（cm²）',answer:[String(odd?4*n:n)]},group('三角形を平行四辺形と比べると？',[reason,'底辺も高さも半分','底辺も高さも同じ'],reason)],
      ['中点で底辺がどう分かれるかな？','三角形は底辺×高さ÷２。底辺はすでに半分だよ。'],
      '三角形は底辺が半分、高さは同じ。さらに２で割るので全体の４分の１。'+(odd?n+'×４＝'+(4*n):4*n+'÷４＝'+n)+' cm²。')
  }
  const w=150+6*variant,j=68+11*variant,u=variant*13-17,ht=86+7*variant;
  const ratio=w/(w+j);
  layout(a+b+c+d+m,[[-w,ht,-17,18],[w,ht,17,18],[u+j,-ht,17,-18],[u-j,-ht,-17,-18],[ratio*u,ht*(1-2*ratio),0,-28]],260,180,orient,flip);
  line(ab);line(cd);line(b+c);line(d+a);line(ac);line(bd);arrow(ab);arrow(cd);
  const left=a+m+d,right=b+m+c,top=c+m+d,bottom=a+m+b;
  const ref=variant%2?right:left,key=ref===left?right:left,common=odd?bottom:top,base=odd?ab:cd;
  const names=[left,right,bottom,top].filter(t=>t!==ref);
  names.forEach(t=>tri(t,0));
  return finish(`${ab}∥${cd} です。△${ref} と等積な三角形を選び、底辺 ${base} の２つの三角形から引く共通部分も選ぼう。`,
    [group('等積な三角形',triLabels(names),'△'+key),group('引く共通部分',triLabels([top,bottom,ref]),'△'+common)],
    ['小さい三角形に同じ部分を足してみよう。','底辺が '+base+' になる２つの三角形を探そう。'],
    '底辺 '+base+' をもつ △'+base+(odd?c:a)+' と △'+base+(odd?d:b)+' は高さが等しく等積。両方から △'+common+' を引くと △'+left+' と △'+right+' の面積が等しい。')
}
};

