// npm start / npm run web: 업데이트 서버와 Expo를 같이 켜요. 업데이트 서버를 못 켜도 앱은 그대로 실행돼요.
import { spawn } from 'node:child_process';

import { startUpdateServer } from './update-server.mjs';

startUpdateServer();
const expo = spawn('expo', ['start', ...process.argv.slice(2)], { stdio: 'inherit', shell: process.platform === 'win32' });
// Ctrl+C는 Expo가 받아서 정리하고, Expo가 끝나면 같이 꺼져요.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => expo.kill('SIGTERM'));
expo.on('error', (e) => {
  console.error(`Expo를 켜지 못했어요: ${e.message}`);
  process.exit(1);
});
expo.on('exit', (code) => process.exit(code ?? 0));
