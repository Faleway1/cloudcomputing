import fs from 'fs/promises';
import path from 'path';
import QRCode from 'qrcode';
import config from './config.js';

export async function generateQRCodes() {
  await fs.mkdir(config.qrStoragePath, { recursive: true });

  await Promise.all(config.choices.map(async (choice) => {
    const voteUrl = `${config.publicBaseUrl}/?choiceId=${choice.id}`;
    const filePath = path.join(config.qrStoragePath, `choice-${choice.id}.png`);
    await QRCode.toFile(filePath, voteUrl, { width: 360, margin: 1 });
  }));
}
