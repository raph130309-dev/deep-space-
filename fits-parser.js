const TESS_DEFAULT_QUALITY_MASK = 21183; // MAST: bits 1,2,3,4,5,6,8,10,13,15

function readFitsHeader(bytes,offset){
  const decoder=new TextDecoder('ascii');let cards=[],end=offset;
  for(let p=offset;p+80<=bytes.length;p+=80){const card=decoder.decode(bytes.subarray(p,p+80));cards.push(card);end=p+80;if(card.slice(0,8).trim()==='END')break;}
  const header={};
  for(const card of cards){const key=card.slice(0,8).trim();if(!key||key==='END'||card[8]!=='=')continue;let value=card.slice(10).split('/')[0].trim();if(value.startsWith("'"))value=value.slice(1,value.lastIndexOf("'"));else if(value==='T')value=true;else if(value==='F')value=false;else if(value!=='')value=Number(value);header[key]=value;}
  return {header,dataOffset:Math.ceil(end/2880)*2880};
}
function parseTessFits(buffer, qualityMask=TESS_DEFAULT_QUALITY_MASK){
  const raw=buffer instanceof ArrayBuffer?buffer:buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
  const bytes=new Uint8Array(raw),view=new DataView(raw);let offset=0,table=null;
  while(offset+2880<=bytes.length){const parsed=readFitsHeader(bytes,offset),h=parsed.header;const dataBytes=Number(h.NAXIS1||0)*Number(h.NAXIS2||0);if(h.XTENSION==='BINTABLE'&&h.NAXIS1&&h.NAXIS2){table={header:h,offset:parsed.dataOffset,rowLength:Number(h.NAXIS1),rows:Number(h.NAXIS2)};break;}offset=parsed.dataOffset+Math.ceil(dataBytes/2880)*2880;}
  if(!table)throw new Error('Aucune table FITS BINTABLE trouvée.');
  const columns=[];let colOffset=0;
  for(let i=1;i<=Number(table.header.TFIELDS||0);i++){const name=String(table.header['TTYPE'+i]||'').trim().toUpperCase(),form=String(table.header['TFORM'+i]||'').trim().toUpperCase(),match=form.match(/^([0-9]*)([A-Z])(?:\\(.*\\))?$/);if(!match)continue;const repeat=Number(match[1]||1),code=match[2],sizes={L:1,B:1,I:2,J:4,K:8,A:1,E:4,D:8,C:8,M:16},size=(sizes[code]||0)*repeat;columns.push({name,offset:colOffset,repeat,code,size});colOffset+=size;}
  const find=name=>columns.find(c=>c.name===name),timeCol=find('TIME'),fluxCol=find('PDCSAP_FLUX')||find('SAP_FLUX'),qualityCol=find('QUALITY');
  if(!timeCol||!fluxCol)throw new Error('Le fichier ne contient pas TIME et SAP_FLUX/PDCSAP_FLUX.');
  function numberAt(row,col){const p=table.offset+row*table.rowLength+col.offset;if(col.code==='D')return view.getFloat64(p,false);if(col.code==='E')return view.getFloat32(p,false);if(col.code==='J')return view.getInt32(p,false);if(col.code==='I')return view.getInt16(p,false);if(col.code==='K')return Number(view.getBigInt64(p,false));return NaN;}
  const points=[];let rejectedQuality=0,rejectedNaN=0,retainedFlagged=0;
  for(let i=0;i<table.rows;i++){const t=numberAt(i,timeCol),y=numberAt(i,fluxCol),q=qualityCol?numberAt(i,qualityCol):0;if(!Number.isFinite(t)||!Number.isFinite(y)||t<0||!Number.isFinite(q)){rejectedNaN++;continue;}if(qualityCol&&(q&qualityMask)!==0){rejectedQuality++;continue;}if(q!==0)retainedFlagged++;points.push({t,y,quality:q});}
  if(points.length<10)throw new Error('Moins de 10 mesures valides après les contrôles qualité.');
  return {points,fluxName:fluxCol.name,total:table.rows,rejectedQuality,rejectedNaN,retainedFlagged,qualityMask};
}
if(typeof module!=='undefined'&&module.exports)module.exports={parseTessFits,TESS_DEFAULT_QUALITY_MASK};
if(typeof window!=='undefined')window.parseTessFits=parseTessFits;
