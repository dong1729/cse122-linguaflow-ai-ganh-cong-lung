if(process.env.LF_HOSTED==="1"||process.env.LF_TEAM_CONTAINER==="1"||process.env.LF_AI_BASE_URL)
  throw Error("Chỉ sử dụng trên máy cá nhân với FreeLLMAPI cục bộ.");
// Only use the team member’s own explicitly configured local gateway.
if(!process.env.FREELLMAPI_API_KEY && process.env.LF_USE_CODEX_KEY!=="1")
  throw Error("Đặt FREELLMAPI_API_KEY riêng cho máy này hoặc chạy npm run team để dùng bản thường.");
process.env.PORT ||= '5217';
process.env.LF_TEAM_AI_PREVIEW='1';
await import("./start-team.mjs");
