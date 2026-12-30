// Install only in the dedicated mailbox. Enable the Advanced Gmail service.
const sender = 'delhi.dwarka@time4education.com';
const subjectTerms = ['schedule','cat','27'];
function textCell(html) {
  return html.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ')
    .replace(/&amp;/gi,'&').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
}

function parseClasses(html, sent) {
  const result = [];
  for (const table of html.split(/<table\b[^>]*>/i).slice(1)) {
    let header = false;
    for (const row of table.split(/<\/table>/i)[0].split(/<\/tr>/i)) {
      const cells = Array.from(row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi),m=>textCell(m[1]));
      if (['DATE|TOPIC|HO|FM|TIME','DATE|TOPIC|MAT|FM|BATCH TIME'].includes(cells.join('|').toUpperCase())) {header=true;continue}
      if (!header || !cells.length) continue;
      const [day,topic,,,time] = cells;
      const d = day.match(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat),?\s*(\d{1,2})\s+([a-z]{3})(?:\s+(\d{4}))?$/i);
      const t = time && time.replace(/\s/g,'').match(/^[-–—]?(0?[1-9]|1[012])[:.]([0-5]\d)(am|pm)$/i);
      if (!d || !t || !topic || cells.length!==5) throw Error('Unexpected timetable row');
      const month = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(d[3].toLowerCase());
      const year = Number(sent.slice(0,4));
      const date = [year-1,year,year+1].map(y=>new Date(Date.UTC(y,month,+d[2])))
        .find(x=>x.getUTCMonth()===month && x.getUTCDate()===+d[2] &&
          (!d[4] || x.getUTCFullYear()===+d[4]) &&
          x.toUTCString().slice(0,3).toLowerCase()===d[1].toLowerCase() &&
          Math.abs(x.getTime()-Date.parse(sent))<=90*86400000);
      if (!date) throw Error('Check class date and original email date');
      const minute = (+t[1]%12 + (t[3].toLowerCase()==='pm'?12:0))*60 + Number(t[2]);
      result.push({date:date.toISOString().slice(0,10),topic,minute});
    }
    if (result.length) break;
  }
  if (!result.length) throw Error('No matching HTML timetable');
  return result;
}

function htmlBody(part) {
  if (part.filename) return '';
  const data = part.body && part.body.data;
  if (part.mimeType==='text/html' && data) {
    // Apps Script can supply decoded bytes instead of the REST base64url string.
    if (typeof data!=='string') return Utilities.newBlob(data).getDataAsString('UTF-8');
    if (/<table\b/i.test(data)) return data;
    const encoded = data.replace(/\s/g,'').replace(/\+/g,'-').replace(/\//g,'_');
    const padded = encoded.padEnd(Math.ceil(encoded.length/4)*4,'=');
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(padded)).getDataAsString('UTF-8');
  }
  return (part.parts||[]).map(htmlBody).join('');
}

// Set TIME_FORWARDER to the personal Gmail address used for manual forwards.
function sourceDate(headers, timestamp, forwarder) {
  const get = name => (headers.find(h=>h.name.toLowerCase()===name)||{}).value || '';
  const from = get('from').trim().replace(/^.*<([^<>]+)>$/,'$1').toLowerCase();
  const title = get('subject').trim();
  const words = title.toLowerCase().split(/[^a-z0-9]+/);
  if (!subjectTerms.every(term=>words.includes(term))) return null;
  if (from===sender || (forwarder && from===forwarder && /^fwd?:/i.test(title)))
    return Utilities.formatDate(new Date(timestamp),'Asia/Kolkata','yyyy-MM-dd');
  return null;
}

function syncTime() {
  const props = PropertiesService.getScriptProperties();
  if ((props.getProperty('TIME_SYNC_TOKEN')||'').length<32) throw Error('Set TIME_SYNC_TOKEN');
  const start = Number(props.getProperty('TIME_START_MS'));
  if (!start) {
    props.setProperty('TIME_START_MS',String(Date.now()));
    console.log('Ready for new TIME emails. Existing messages skipped.');
    return;
  }
  const firstDay = Utilities.formatDate(new Date(start),'Asia/Kolkata','yyyy-MM-dd');
  const forwarder = (props.getProperty('TIME_FORWARDER')||'').trim().toLowerCase();
  if (forwarder && !/^[a-z0-9._%+-]+@[a-z0-9.-]+$/.test(forwarder))
    throw Error('TIME_FORWARDER must be a single email address');
  const sources = forwarder ? '{from:'+sender+' from:'+forwarder+'}' : 'from:'+sender;
  const q = 'after:'+Math.floor(start/1000)+' '+sources+' '+subjectTerms.map(term=>'subject:'+term).join(' ');
  let pageToken, imported=0, failed=0;
  do {
    const page = Gmail.Users.Messages.list('me',{q,maxResults:100,pageToken});
    for (const {id} of page.messages||[]) {
      if (props.getProperty('done_'+id)) continue;
      const meta = Gmail.Users.Messages.get('me',id,{format:'metadata',metadataHeaders:['From','Subject']});
      if (!(Number(meta.internalDate)>start)) continue;
      const sent = sourceDate(meta.payload.headers,Number(meta.internalDate),forwarder);
      if (!sent) continue;
      const payload = Gmail.Users.Messages.get('me',id,{format:'full'}).payload;
      let classes;
      try {
        classes = parseClasses(htmlBody(payload),sent).filter(c=>c.date>=firstDay);
      } catch (e) {console.warn(id+' '+e.message); failed++;continue}
      const record = JSON.stringify({sent,received:Number(meta.internalDate),classes});
      props.setProperty('done_'+id,record);
      imported+=classes.length;
    }
    pageToken=page.nextPageToken;
  } while (pageToken);
  console.log('Imported rows: '+imported);
  if (failed) throw Error('Check '+failed+' skipped timetable(s) in execution log');
}

// The web endpoint can only read cached class rows. Gmail runs on a private trigger.
function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TIME_SYNC_TOKEN');
  if (!token || token.length<32 || e.postData.contents!==token)
    return ContentService.createTextOutput('Denied');
  const start = Number(props.getProperty('TIME_START_MS'));
  const rows = new Map();
  Object.entries(props.getProperties()).filter(([key])=>key.startsWith('done_'))
    .map(([,value])=>JSON.parse(value))
    .filter(record=>start && record.received>start)
    .sort((a,b)=>a.sent.localeCompare(b.sent)||a.received-b.received)
    .forEach(record=>{
      for (const c of record.classes) rows.set(c.date+'|'+c.topic.toLowerCase(),c);
    });
  return ContentService.createTextOutput(JSON.stringify([...rows.values()]))
    .setMimeType(ContentService.MimeType.JSON);
}
