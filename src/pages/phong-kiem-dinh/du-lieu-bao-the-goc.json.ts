// v6 #16: /phong-kiem-dinh/du-lieu-bao-the-goc.json = chỉ bao thể nguyên văn (chưa che tên), khoảng 3 KB.
// Kính lúp, kính hiển vi nạp bản này cùng du-lieu-ban.json; bàn phân loại vẫn nạp du-lieu-bao-the.json (có deNham).
import type { APIRoute } from 'astro';
import { taoDuLieuGame } from '../../game/xuat-du-lieu';
import { taoBaoTheGoc } from '../../xuong/bo-sung';

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(taoBaoTheGoc(await taoDuLieuGame())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
