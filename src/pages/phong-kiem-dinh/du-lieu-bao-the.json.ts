// Bản bổ sung cho Xưởng (v5 PD-2): /phong-kiem-dinh/du-lieu-bao-the.json = bao thể nguyên văn (chưa che tên)
// và mục deNham bản gọn bỏ. Kính lúp, kính hiển vi, bàn phân loại nạp cùng du-lieu-ban.json thay cho du-lieu.json.
import type { APIRoute } from 'astro';
import { taoDuLieuGame } from '../../game/xuat-du-lieu';
import { taoBoSung } from '../../xuong/bo-sung';

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(taoBoSung(await taoDuLieuGame())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
