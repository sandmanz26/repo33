import { Minus, Plus } from '@phosphor-icons/react'
import { Btn, IkonBtn } from '../ui/kit'
import { salin, terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { PECAHAN } from '../lib/kecil'
import { num, rp, terbilang } from '../lib/format'

export default function UangTunai() {
  const [n, setN] = useStored<Record<number, number>>('uang-tunai', {}), total = PECAHAN.reduce((a, p) => a + p * (n[p] ?? 0), 0)
  return <><div className="kotak"><div className="jawab"><b data-testid="tunai">{rp(total)}</b><span>{total ? terbilang(total) + ' rupiah' : 'Isi jumlah lembar atau kepingnya'}</span></div></div>
    <div className="kotak" style={{ gap: 8 }}>{PECAHAN.map(p => <div key={p} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span style={{ flex: 1 }}><b>{num(p)}</b>{n[p] > 0 && <small className="redup" style={{ display: 'block' }}>{rp(p * n[p])}</small>}</span><IkonBtn ikon={Minus} label={`Kurangi ${num(p)}`} disabled={!n[p]} onClick={() => setN(o => ({ ...o, [p]: Math.max(0, (o[p] ?? 0) - 1) }))} /><input className="isian" inputMode="numeric" aria-label={`Jumlah ${num(p)}`} placeholder="0" style={{ width: 72, padding: '11px 4px', textAlign: 'center', fontWeight: 650 }} value={n[p] || ''} onChange={e => setN(o => ({ ...o, [p]: Math.min(99999, Number(e.target.value.replace(/\D/g, '')) || 0) }))} /><IkonBtn ikon={Plus} label={`Tambah ${num(p)}`} onClick={() => setN(o => ({ ...o, [p]: (o[p] ?? 0) + 1 }))} /></div>)}</div>
    <div className="aksi"><Btn disabled={!total} onClick={() => { const l = n; setN({}); terhapus('Hitungan dikosongkan', () => setN(l)) }}>Kosongkan</Btn><Btn jenis="utama" disabled={!total} onClick={() => salin(PECAHAN.filter(p => n[p]).map(p => `${num(p)} × ${num(n[p])} = ${rp(p * n[p])}`).join('\n') + `\nTotal ${rp(total)}`, 'Rincian')}>Salin rincian</Btn></div></>
}
