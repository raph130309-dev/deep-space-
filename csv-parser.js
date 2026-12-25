(function(root){
  function detectDelimiter(text){
    const firstRecord=String(text).replace(/^\\uFEFF/,'').split(/\\r?\\n/).find(line=>line.trim())||'';
    const counts={',':0,';':0,'\\t':0};
    let quoted=false;
    for(let i=0;i<firstRecord.length;i++){
      const ch=firstRecord[i];
      if(ch==='"'&&quoted&&firstRecord[i+1]==='"'){i++;continue;}
      if(ch==='"'){quoted=!quoted;continue;}
      if(!quoted&&Object.prototype.hasOwnProperty.call(counts,ch))counts[ch]++;
    }
    return Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][1]>0
      ?Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0]
      :',';
  }
  function parseCSV(text){
    const source=String(text).replace(/^\\uFEFF/,'');
    const delimiter=detectDelimiter(source);
    const rows=[];
    let row=[],field='',quoted=false;
    for(let i=0;i<source.length;i++){
      const ch=source[i];
      if(ch==='"'){
        if(quoted&&source[i+1]==='"'){field+='"';i++;}
        else quoted=!quoted;
      }else if(ch===delimiter&&!quoted){
        row.push(field.trim());field='';
      }else if((ch==='\\n'||ch==='\\r')&&!quoted){
        if(ch==='\\r'&&source[i+1]==='\\n')i++;
        row.push(field.trim());field='';
        if(row.some(value=>value!==''))rows.push(row);
        row=[];
      }else field+=ch;
    }
    row.push(field.trim());
    if(row.some(value=>value!==''))rows.push(row);
    return rows;
  }
  const api={parseCSV,detectDelimiter};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.DeepSpaceCSV=api;
})(typeof globalThis!=='undefined'?globalThis:this);
