"""Tải một ảnh từ Wikimedia Commons vào Thư viện ảnh, kèm ghi công đúng giấy phép.

Dùng:  python scripts/anh/lay-anh-commons.py "File:Rubellite tourmaline 1.jpg" tourmaline-rubellite "Tourmaline rubellite đã mài giác" "Tourmaline"
  đối số: <tên file Commons> <mã ảnh> <tên ảnh tiếng Việt> <đá / chủ đề>

- Chỉ nhận giấy phép mở: CC0, Public domain, CC BY, CC BY-SA (mọi phiên bản). Giấy phép khác → dừng.
- Tải bản thu nhỏ rộng 1200 px (không tải bản gốc) vào public/images/thu-vien/<mã>/anh.jpg.
- Ghi src/content/thu-vien/<mã>.yaml (loai: anh-da, tacGia, giayPhep, nguonAnh).
- Không ghi đè: mã đã có thì dừng.
"""
import json, re, sys, os, html, urllib.parse, urllib.request
sys.stdout.reconfigure(encoding="utf-8")

UA = 'gem-wiki-image-fetch/1.0 (educational, non-commercial)'
GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HOP_LE = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? \d(\.\d)?)', re.I)


def lay(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def sach(s):
    s = re.sub(r'<[^>]+>', '', s or '')
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


def yaml_str(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    ten_file, ma, ten, nhom = sys.argv[1:]
    if not ten_file.startswith('File:'):
        ten_file = 'File:' + ten_file
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', ma):
        sys.exit('Mã ảnh chỉ gồm chữ thường không dấu, số và gạch nối.')
    yml = os.path.join(GOC, 'src', 'content', 'thu-vien', ma + '.yaml')
    thu_muc = os.path.join(GOC, 'public', 'images', 'thu-vien', ma)
    if os.path.exists(yml) or os.path.exists(thu_muc):
        sys.exit(f'Mã {ma} đã có, chọn mã khác.')

    q = urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'titles': ten_file, 'prop': 'imageinfo',
        'iiprop': 'url|extmetadata|mime', 'iiurlwidth': '1200',
        'iiextmetadatafilter': 'LicenseShortName|Artist|Credit|UsageTerms',
    })
    d = json.loads(lay('https://commons.wikimedia.org/w/api.php?' + q))
    trang = next(iter(d['query']['pages'].values()))
    if 'imageinfo' not in trang:
        sys.exit(f'Không thấy file {ten_file} trên Commons.')
    ii = trang['imageinfo'][0]
    m = ii.get('extmetadata', {})
    giay_phep = sach(m.get('LicenseShortName', {}).get('value'))
    if not HOP_LE.match(giay_phep):
        sys.exit(f'Giấy phép "{giay_phep}" không thuộc CC0 / PD / CC BY / CC BY-SA, bỏ qua.')
    if 'jpeg' not in ii.get('mime', '') and 'png' not in ii.get('mime', ''):
        sys.exit(f'Định dạng {ii.get("mime")} không dùng được.')
    tac_gia = sach(m.get('Artist', {}).get('value')) or 'Không rõ tác giả'
    if len(tac_gia) > 80:
        tac_gia = tac_gia[:77].rstrip() + '…'
    du_lieu = lay(ii.get('thumburl') or ii['url'])

    os.makedirs(thu_muc)
    with open(os.path.join(thu_muc, 'anh.jpg'), 'wb') as f:
        f.write(du_lieu)
    with open(yml, 'w', encoding='utf-8', newline='\n') as f:
        f.write(
            f"ten: {yaml_str(ten)}\n"
            f"anh: /images/thu-vien/{ma}/anh.jpg\n"
            f"nhom: {yaml_str(nhom)}\n"
            f"loai: anh-da\n"
            f"fileGoc: {yaml_str(ten_file)}\n"
            f"tacGia: {yaml_str(tac_gia)}\n"
            f"giayPhep: {yaml_str(giay_phep)}\n"
            f"nguonAnh: {ii['descriptionurl']}\n"
        )
    print(f'OK {ma}: {giay_phep}, {tac_gia}, {len(du_lieu)//1024} KB')
    print(f'Chèn vào bài: ![{ten}](/images/thu-vien/{ma}/anh.jpg)')


if __name__ == '__main__':
    main()
