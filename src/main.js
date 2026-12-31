import { UniversalConnector } from '@reown/appkit-universal-connector';
const PROJECT_ID = '54aca1491a58b81435aa4d3d4c27f647';
const BSC = { id: 56, chainNamespace: 'eip155', caipNetworkId: 'eip155:56', name: 'BNB Smart Chain', nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }, rpcUrls: { default: { http: ['https://bsc-dataseed.bnbchain.org'] } } };
const RPC = 'https://bsc-dataseed.bnbchain.org';
const USDT = '0x55d398326f99059fF775485246999027B3197955';
let connector = null;
let connectedAddress = null;
const connectButton = document.getElementById('connectBtn');
const status = document.getElementById('status');
const connectionState = document.getElementById('connectionState');
if (!connectButton || !status || !connectionState) throw new Error('لم يتم العثور على عناصر الاتصال');
const connectedBox = document.createElement('div');
connectedBox.className = 'address-box';
connectedBox.style.display = 'none';
connectedBox.style.marginTop = '12px';
connectButton.insertAdjacentElement('afterend', connectedBox);
const balances = document.createElement('section');
balances.style.cssText = 'display:none;margin-top:16px;padding:16px;border:1px solid #293449;border-radius:14px;background:#0b101a;color:#f8fafc;text-align:right';
balances.innerHTML = '<h2 style="font-size:17px;margin:0 0 12px">أرصدة المحفظة (قراءة فقط)</h2><p>رصيد BNB: <strong id="bnbBalance">—</strong></p><p>رصيد USDT: <strong id="usdtBalance">—</strong></p><button id="refreshBalances" type="button" class="btn-copy">تحديث الأرصدة</button><p style="font-size:11px;color:#94a3b8;line-height:1.7">هذه الصفحة لا تنشئ معاملات إرسال ولا تطلب صلاحية إنفاق.</p>';
connectedBox.insertAdjacentElement('afterend', balances);
const disconnectButton = document.createElement('button');
disconnectButton.textContent = 'فصل المحفظة';
disconnectButton.className = 'btn-copy';
disconnectButton.style.display = 'none';
balances.insertAdjacentElement('afterend', disconnectButton);
function getAddress(session) { const accounts = session?.namespaces?.eip155?.accounts || []; const account = accounts.find(item => item.startsWith('eip155:56:')); return account ? account.split(':')[2] : null; }
async function rpc(method, params = []) { const response = await fetch(RPC, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }) }); if (!response.ok) throw new Error('تعذر الاتصال بشبكة BNB'); const result = await response.json(); if (result.error) throw new Error(result.error.message || 'خطأ RPC'); return result.result; }
function formatUnits(raw, decimals = 18) { const value = BigInt(raw); const base = 10n ** BigInt(decimals); const whole = value / base; const fraction = (value % base).toString().padStart(decimals, '0').slice(0, 6).replace(/0+$/, ''); return fraction ? whole.toString() + '.' + fraction : whole.toString(); }
async function refreshBalances() { if (!connectedAddress) return; const bnb = document.getElementById('bnbBalance'); const usdt = document.getElementById('usdtBalance'); bnb.textContent = 'جارٍ التحميل...'; usdt.textContent = 'جارٍ التحميل...'; try { const results = await Promise.all([rpc('eth_getBalance', [connectedAddress, 'latest']), rpc('eth_call', [{ to: USDT, data: '0x70a08231' + connectedAddress.slice(2).toLowerCase().padStart(64, '0') }, 'latest'])]); bnb.textContent = formatUnits(results[0]) + ' BNB'; usdt.textContent = formatUnits(results[1]) + ' USDT'; } catch (error) { bnb.textContent = 'تعذر القراءة'; usdt.textContent = error.message; } }
function showAccount(account) { connectedAddress = account || null; if (connectedAddress) { connectedBox.textContent = 'المحفظة المتصلة: ' + connectedAddress; connectedBox.style.display = 'block'; balances.style.display = 'block'; connectionState.textContent = 'المحفظة متصلة على BNB Smart Chain'; connectButton.textContent = 'المحفظة متصلة'; connectButton.disabled = true; disconnectButton.style.display = 'block'; refreshBalances(); } else { connectedBox.textContent = ''; connectedBox.style.display = 'none'; balances.style.display = 'none'; connectionState.textContent = 'المحفظة غير متصلة'; connectButton.textContent = 'ربط المحفظة'; connectButton.disabled = false; disconnectButton.style.display = 'none'; } window.dispatchEvent(new CustomEvent('ahmed-wallet-changed', { detail: { address: connectedAddress } })); }
async function initializeWallet() { try { status.textContent = 'جاري تجهيز الاتصال...'; connector = await UniversalConnector.init({ projectId: PROJECT_ID, metadata: { name: 'Ahmed Wallet Lab', description: 'ربط وقراءة أرصدة محفظة BNB Smart Chain', url: window.location.origin, icons: [] }, networks: [{ methods: [], chains: [BSC], events: ['accountsChanged', 'chainChanged'], namespace: 'eip155' }] }); const address = getAddress(connector.provider.session); if (address) { showAccount(address); status.textContent = 'تم استعادة اتصال المحفظة'; } else { status.textContent = 'جاهز لربط المحفظة'; } } catch (error) { status.textContent = 'تعذر تجهيز الاتصال: ' + (error.message || 'خطأ غير معروف'); } }
connectButton.addEventListener('click', async () => { if (!connector) { status.textContent = 'انتظر حتى يكتمل تجهيز الاتصال'; return; } connectButton.disabled = true; status.textContent = 'جاري فتح طلب الاتصال...'; try { const result = await connector.connect(); const address = getAddress(result.session); if (!address) throw new Error('لم يتم العثور على حساب BNB متصل'); showAccount(address); status.textContent = 'تم الاتصال بالمحفظة بنجاح'; } catch (error) { status.textContent = 'تعذر الاتصال: ' + (error.message || 'خطأ غير معروف'); connectButton.disabled = false; } });
disconnectButton.addEventListener('click', async () => { try { await connector.disconnect(); showAccount(null); status.textContent = 'تم فصل المحفظة'; } catch (error) { status.textContent = 'تعذر فصل المحفظة: ' + (error.message || 'خطأ غير معروف'); } });
document.getElementById('refreshBalances').addEventListener('click', refreshBalances);
initializeWallet().then(() => { const shouldConnect = new URLSearchParams(window.location.search).get('connect') === '1'; if (shouldConnect && !connectedAddress) { status.textContent = 'طلب الربط جاهز؛ وافق على الاتصال من Trust Wallet للمتابعة.'; connectButton.click(); } });