// Conversations with Lumi and practice sets. Each row belongs to one learner, and only that learner reads it.
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
export const maxTurns=12, maxChats=50;
export function aiStore(db,now=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS ai_chats(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, scenario TEXT NOT NULL,
      turns TEXT NOT NULL, summary TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS ai_chats_user ON ai_chats(user_id,updated_at);
    CREATE TABLE IF NOT EXISTS ai_practice(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, items TEXT NOT NULL,
      answers TEXT, score INTEGER, created_at INTEGER NOT NULL, finished_at INTEGER);
    CREATE INDEX IF NOT EXISTS ai_practice_user ON ai_practice(user_id,id);`);
  const own=(table,userId,id)=>{
    const row=Number.isSafeInteger(id)?db.prepare(`SELECT * FROM ${table} WHERE id=? AND user_id=?`).get(id,userId):null;
    return row||fail(404,"Không tìm thấy nội dung này trong tài khoản của bạn.");
  };
  const chat=r=>({id:r.id,scenario:JSON.parse(r.scenario),turns:JSON.parse(r.turns),summary:r.summary?JSON.parse(r.summary):null,updatedAt:r.updated_at,maxTurns});
  const count=userId=>db.prepare("SELECT COUNT(*) n FROM ai_chats WHERE user_id=?").get(userId).n;
  const learnerTurns=turns=>turns.filter(t=>t.by==="learner").length;
  const room=userId=>{if(count(userId)>=maxChats)fail(409,`Bạn đã lưu ${maxChats} cuộc hội thoại. Hãy xóa bớt trước khi bắt đầu cuộc mới.`)};
  // The answers stay on the server until the learner has submitted.
  const practice=r=>{
    const items=JSON.parse(r.items),answers=r.answers?JSON.parse(r.answers):null;
    return {id:r.id,createdAt:r.created_at,score:r.score,answers,
      items:items.map(({answer,explain,...q})=>answers?{...q,answer,explain}:q)};
  };
  return {
    learnerTurns,room,
    chats:userId=>db.prepare("SELECT * FROM ai_chats WHERE user_id=? ORDER BY updated_at DESC,id DESC").all(userId).map(chat)
      .map(({turns,scenario,summary,...c})=>({...c,title:scenario.title,scenarioId:scenario.id,done:!!summary,said:learnerTurns(turns)})),
    chat:(userId,id)=>chat(own("ai_chats",userId,id)),
    startChat(userId,scenario,opening){
      room(userId);
      const at=now();
      const {lastInsertRowid}=db.prepare("INSERT INTO ai_chats(user_id,scenario,turns,created_at,updated_at) VALUES(?,?,?,?,?)")
        .run(userId,JSON.stringify(scenario),JSON.stringify([{by:"lumi",...opening}]),at,at);
      return this.chat(userId,Number(lastInsertRowid));
    },
    // "before" is the text the reply was made for. Another tab may have moved the chat on meanwhile.
    saveChat(userId,id,before,{turns,summary}){
      const r=db.prepare("UPDATE ai_chats SET turns=?,summary=?,updated_at=? WHERE id=? AND user_id=? AND turns=? AND summary IS NULL")
        .run(JSON.stringify(turns),summary?JSON.stringify(summary):null,now(),id,userId,JSON.stringify(before));
      if(!r.changes)fail(409,"Cuộc hội thoại đã thay đổi ở thẻ khác. Hãy mở lại.");
      return this.chat(userId,id);
    },
    deleteChat(userId,id){own("ai_chats",userId,id);db.prepare("DELETE FROM ai_chats WHERE id=? AND user_id=?").run(id,userId)},
    practices:userId=>db.prepare("SELECT * FROM ai_practice WHERE user_id=? ORDER BY id DESC LIMIT 10").all(userId).map(practice),
    addPractice(userId,items){
      const {lastInsertRowid}=db.prepare("INSERT INTO ai_practice(user_id,items,created_at) VALUES(?,?,?)").run(userId,JSON.stringify(items),now());
      return practice(own("ai_practice",userId,Number(lastInsertRowid)));
    },
    submitPractice(userId,id,answers){
      const row=own("ai_practice",userId,id),items=JSON.parse(row.items);
      if(row.answers)fail(409,"Bài luyện này đã nộp.");
      if(!Array.isArray(answers)||answers.length!==items.length||!answers.every(a=>Number.isInteger(a)&&a>=0&&a<4))fail(400,"Hãy trả lời đủ các câu.");
      const score=items.filter((q,i)=>q.answer===answers[i]).length;
      db.prepare("UPDATE ai_practice SET answers=?,score=?,finished_at=? WHERE id=? AND user_id=? AND answers IS NULL").run(JSON.stringify(answers),score,now(),id,userId);
      return practice(own("ai_practice",userId,id));
    }
  };
}
