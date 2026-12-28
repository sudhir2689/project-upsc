// Install only in the dedicated mailbox. Enable the Advanced Gmail service.
const sender = 'delhi.dwarka@time4education.com';
const subject = 'DW-Schedule CAT 27 BATCH-WEEKDAY';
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
      if (cells.join('|').toUpperCase()==='DATE|TOPIC|HO|FM|TIME') {header=true;continue}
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
  if (part.mimeType==='text/html' && part.body.data)
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString('UTF-8');
  return (part.parts||[]).map(htmlBody).join('');
}

function sourceDate(headers, primary, timestamp) {
  const get = name => (headers.find(h=>h.name.toLowerCase()===name)||{}).value || '';
  const from = get('from').trim().replace(/^.*<([^<>]+)>$/,'$1').toLowerCase();
  const title = get('subject').trim();
  if (from===sender && title===subject)
    return Utilities.formatDate(new Date(timestamp),'Asia/Kolkata','yyyy-MM-dd');
  if (from===primary && title.startsWith(subject+' | ')) {
    const date = title.slice(subject.length+3);
    if (/^\d{4}-\d\d-\d\d$/.test(date)) return date;
  }
  return null;
}

function syncTime() {
  const props = PropertiesService.getScriptProperties();
  const primary = (props.getProperty('PRIMARY_EMAIL')||'').trim().toLowerCase();
  const token = props.getProperty('TIME_SYNC_TOKEN')||'';
  if (!/^[\w.+-]+@[\w.-]+$/.test(primary) || token.length<32) throw Error('Set both script properties');
  const q = '{from:'+sender+' from:'+primary+'} subject:"'+subject+'"';
  let pageToken, imported=0, failed=0;
  do {
    const page = Gmail.Users.Messages.list('me',{q,maxResults:100,pageToken});
    for (const {id} of page.messages||[]) {
      if (props.getProperty('done_'+id)) continue;
      const meta = Gmail.Users.Messages.get('me',id,{format:'metadata',metadataHeaders:['From','Subject']});
      const sent = sourceDate(meta.payload.headers,primary,Number(meta.internalDate));
      if (!sent) continue;
      const html = htmlBody(Gmail.Users.Messages.get('me',id,{format:'full'}).payload);
      let classes;
      try {
        if (meta.payload.headers.some(h=>h.name.toLowerCase()==='subject' && h.value.includes(' | ')) &&
            !html.toLowerCase().includes(sender)) throw Error('Missing original sender');
        classes = parseClasses(html,sent);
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
  const rows = new Map();
  Object.entries(props.getProperties()).filter(([key])=>key.startsWith('done_'))
    .map(([,value])=>JSON.parse(value))
    .sort((a,b)=>a.sent.localeCompare(b.sent)||a.received-b.received)
    .forEach(record=>{
      for (const c of record.classes) rows.set(c.date+'|'+c.topic.toLowerCase(),c);
    });
  return ContentService.createTextOutput(JSON.stringify([...rows.values()]))
    .setMimeType(ContentService.MimeType.JSON);
}
