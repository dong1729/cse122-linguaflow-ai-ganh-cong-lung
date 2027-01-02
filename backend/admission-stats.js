// Track one cohort by start date in Viet Nam. Each stage includes the preceding one.
const zone="+07:00",limit=12;
function invalid(){throw Object.assign(Error("Kiểm tra khoảng ngày, mốc hoặc số trang."),{status:400})}
function boundary(day){
  if(!/^\d{4}-\d\d-\d\d$/.test(day))invalid();
  const ms=Date.parse(day+"T00:00:00"+zone);
  if(!Number.isFinite(ms)||new Date(ms+7*3600000).toISOString().slice(0,10)!==day)invalid();
  return ms;
}
export function admissionStats(db,user,params){
  if(user?.role!=="admin")throw Object.assign(Error("Cần quyền quản trị."),{status:403});
  const from=params.get("from"),until=params.get("until");
  const lo=from?boundary(from):0,hi=until?boundary(until)+86400000:Number.MAX_SAFE_INTEGER;
  const stage=Number(params.get("stage")??0),page=Number(params.get("page")??1);
  if(lo>=hi||!Number.isInteger(stage)||stage<0||stage>5||!Number.isSafeInteger(page)||page<1||page>100000)invalid();
  const cohort=`WITH cohort AS (
    SELECT p.created,p.rowid seq,NULLIF(a.id,CASE a.guest WHEN '' THEN a.id END) application,COALESCE(e.class_id,NULLIF(a.class_id,'')) classId,
      CASE WHEN p.submitted IS NULL THEN 0
      WHEN a.id IS NULL THEN 1
      WHEN e.account IS NULL THEN 2
      WHEN a.state<>'activated' THEN 3
      WHEN EXISTS (SELECT 1 FROM learning_records l WHERE l.student=e.account AND l.entity='progressLogs')
        OR EXISTS (SELECT 1 FROM grammar_attempts g WHERE g.student=e.account
        AND json_array_length(g.progress,'$.attempts')>0) THEN 5
      ELSE 4 END reached
    -- Hồ sơ hết hạn lưu bị xóa thông tin (guest rỗng) nhưng vẫn tính vào phễu, chỉ không còn mở được.
    FROM placement_attempts p LEFT JOIN applications a ON a.attempt=p.id AND a.guest IN (p.guest,'')
    LEFT JOIN enrollment e ON e.application=a.id WHERE p.created>=? AND p.created<?
  ) `;
  db.exec("BEGIN");
  try{
    const counts=Array(6).fill(0);
    for(const r of db.prepare(cohort+"SELECT reached,COUNT(*) n FROM cohort GROUP BY reached").all(lo,hi))
      for(let i=0;i<=r.reached;i++)counts[i]+=r.n;
    const rows=db.prepare(cohort+`SELECT created,application,classId,reached FROM cohort
      WHERE reached>=? ORDER BY created DESC,seq DESC LIMIT ? OFFSET ?`).all(lo,hi,stage,limit,(page-1)*limit);
    db.exec("COMMIT");
    return {counts,rows,stage,page,pages:Math.max(1,Math.ceil(counts[stage]/limit))};
  }catch(e){db.exec("ROLLBACK");throw e}
}
