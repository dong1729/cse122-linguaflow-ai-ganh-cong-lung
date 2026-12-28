import { rewardEngine } from "../js/domain/reward-engine.js";
export { dayOf, goods } from "../js/domain/reward-engine.js";

export function wallet(db,clock=()=>new Date(),catalogue) {
  db.exec(`CREATE TABLE IF NOT EXISTS reward_log(
    id INTEGER PRIMARY KEY, student INTEGER, ref TEXT, label TEXT, amount INTEGER, stamp TEXT,
    UNIQUE(student,ref));
    CREATE TABLE IF NOT EXISTS reward_equipped(student INTEGER,slot TEXT,item TEXT,PRIMARY KEY(student,slot))`);
  if(db.prepare("PRAGMA user_version").get().user_version<2) {
    try {
      db.exec(`BEGIN IMMEDIATE;
        CREATE TABLE reward_state(student INTEGER PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL);
        CREATE TABLE reward_requests(student INTEGER,request TEXT,fingerprint TEXT,result TEXT,PRIMARY KEY(student,request));
        CREATE INDEX reward_page ON reward_log(student,id);
        PRAGMA user_version=2; COMMIT;`);
    }catch(e){if(db.isTransaction)db.exec("ROLLBACK");throw e;}
  }
  const entries=db.prepare("SELECT id,ref,label,amount,stamp FROM reward_log WHERE student=? ORDER BY id DESC");
  const prior=db.prepare("SELECT * FROM reward_requests WHERE student=? AND request=?");
  return rewardEngine({
    catalogue,
    begin: () => db.exec("BEGIN IMMEDIATE"),
    commit: () => db.exec("COMMIT"),
    rollback() { if(db.isTransaction) db.exec("ROLLBACK"); },
    history: id => entries.all(id),
    wearing: id => db.prepare("SELECT * FROM reward_equipped WHERE student=?").all(id),
    state: id => db.prepare("SELECT * FROM reward_state WHERE student=?").get(id),
    activity: id => db.prepare("SELECT payload,created FROM learning_records WHERE entity='progressLogs' AND student=? ORDER BY id").all(id),
    prior: (id,key) => prior.get(id,key),
    add: (...args) => db.prepare("INSERT INTO reward_log(student,ref,label,amount,stamp) VALUES(?,?,?,?,?)").run(...args),
    set: (...args) => db.prepare("INSERT OR REPLACE INTO reward_equipped(student,slot,item) VALUES(?,?,?)").run(...args),
    save: (...args) => db.prepare("INSERT OR REPLACE INTO reward_state VALUES(?,?,?)").run(...args),
    remember: (...args) => db.prepare("INSERT INTO reward_requests VALUES(?,?,?,?)").run(...args)
  },clock);
}
