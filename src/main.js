
import { UniversalConnector } from '@reown/appkit-universal-connector';

const PROJECT_ID = '54aca1491a58b81435aa4d3d4c27f647';

const BSC = {
  id: 56,
  chainNamespace: 'eip155',
  caipNetworkId: 'eip155:56',
  name: 'BNB Smart Chain',
  nativeCurrency: {
    name: 'BNB',
    symbol: 'BNB',
    decimals: 18
  },
  rpcUrls: {
    default: {
      http: ['https://bsc-dataseed.bnbchain.org']
    }
  }
};

const RPC = 'https://bsc-dataseed.bnbchain.org';

// عقد USDT على BNB Smart Chain
const USDT = '0x55d398326f99059fF775485246999027B3197955';
const CHAIN = 'eip155:56';

let connector = null;
let connectedAddress = null;

const connectButton = document.getElementById('connectBtn');
const status = document.getElementById('status');
const connectionState = document.getElementById('connectionState');

if (!connectButton || !status || !connectionState) {
  throw new Error('لم يتم العثور على عناصر الاتصال');
}

const connectedBox = document.createElement('div');
connectedBox.id = 'connectedWalletAddress';
connectedBox.className = 'address-box';
connectedBox.style.display = 'none';
connectedBox.style.marginTop = '12px';
connectButton.insertAdjacentElement('afterend', connectedBox);

const newConnectButton = connectButton.cloneNode(true);
connectButton.replaceWith(newConnectButton);

const disconnectButton = document.createElement('button');
disconnectButton.textContent = 'فصل المحفظة';
disconnectButton.className = 'btn-copy';
disconnectButton.style.display = 'none';
connectedBox.insertAdjacentElement('afterend', disconnectButton);

// لوحة الأرصدة والتحويلات
const transferPanel = document.createElement('section');

transferPanel.id = 'ahmedTransferPanel';
transferPanel.style.cssText = `
  display:none;
  margin-top:20px;
  padding:18px;
  border:1px solid #d5d5d5;
  border-radius:14px;
  background:#fff;
  color:#222;
  direction:rtl;
`;

transferPanel.innerHTML = `
  <h2>Ahmed Wallet - التحويلات</h2>

  <h3>أرصدة محفظتك</h3>

  <div style="padding:12px;background:#f3f5f7;border-radius:10px;margin-bottom:12px">
    <div>رصيد BNB</div>
    <strong id="bnbBalance">جاري التحميل...</strong>
  </div>

  <div style="padding:12px;background:#f3f5f7;border-radius:10px;margin-bottom:15px">
    <div>رصيد USDT</div>
    <strong id="usdtBalance">جاري التحميل...</strong>
  </div>

  <button id="refreshBalances" type="button"
    style="padding:11px;width:100%;margin-bottom:18px">
    تحديث الأرصدة
  </button>

  <hr>

  <h3>إرسال الأموال</h3>

  <label>اختر العملة</label>
  <select id="transferCurrency"
    style="width:100%;padding:12px;margin:8px 0 15px">
    <option value="BNB">BNB</option>
    <option value="USDT">USDT</option>
  </select>

  <label>عنوان المحفظة المستلمة</label>
  <input id="recipientAddress"
    type="text"
    placeholder="0x..."
    autocomplete="off"
    style="width:100%;padding:12px;margin:8px 0 15px;direction:ltr">

  <label>المبلغ المراد إرساله</label>
  <input id="transferAmount"
    type="text"
    inputmode="decimal"
    placeholder="مثلاً 0.01"
    style="width:100%;padding:12px;margin:8px 0 15px;direction:ltr">

  <button id="sendTransfer" type="button"
    style="width:100%;padding:14px;background:#f0b90b;color:#222;border:0;border-radius:9px;font-weight:bold">
    إرسال من محفظتي
  </button>

  <p id="transferMessage"
    style="margin-top:15px;overflow-wrap:anywhere">
  </p>

  <p style="font-size:12px;color:#777">
    كل عملية إرسال تحتاج موافقتك داخل Trust Wallet.
    لا تشارك العبارة السرية أو المفتاح الخاص.
  </p>
`;

connectedBox.insertAdjacentElement('afterend', transferPanel);

function showAccount(account) {
  connectedAddress = account || null;
  window.ahmedConnectedAccount = connectedAddress;

  if (connectedAddress) {
    connectedBox.textContent =
      'المحفظة المتصلة: ' + connectedAddress;

    connectedBox.style.display = 'block';
    transferPanel.style.display = 'block';

    connectionState.textContent =
      'المحفظة متصلة على BNB Smart Chain';

    newConnectButton.textContent = 'المحفظة متصلة';
    disconnectButton.style.display = 'block';

    refreshBalances();
  } else {
    connectedBox.textContent = '';
    connectedBox.style.display = 'none';
    transferPanel.style.display = 'none';

    connectionState.textContent = 'المحفظة غير متصلة';
    newConnectButton.textContent = 'ربط المحفظة';
    disconnectButton.style.display = 'none';
  }

  window.dispatchEvent(
    new CustomEvent('ahmed-wallet-changed', {
      detail: { address: connectedAddress }
    })
  );
}

function getAddress(session) {
  const accounts = session?.namespaces?.eip155?.accounts || [];

  const account = accounts.find(item =>
    item.startsWith('eip155:56:')
  );

  return account ? account.split(':')[2] : null;
}

async function rpc(method, params = []) {
  const response = await fetch(RPC, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params
    })
  });

  const result = await response.json();

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.result;
}

function formatUnits(value, decimals = 18) {
  const number = BigInt(value);
  const base = 10n ** BigInt(decimals);

  const whole = number / base;
  const fraction = (number % base)
    .toString()
    .padStart(decimals, '0')
    .slice(0, 6);

  return whole.toString() + '.' + fraction;
}

async function refreshBalances() {
  if (!connectedAddress) return;

  const bnbElement = document.getElementById('bnbBalance');
  const usdtElement = document.getElementById('usdtBalance');

  try {
    bnbElement.textContent = 'جاري التحميل...';
    usdtElement.textContent = 'جاري التحميل...';

    const bnbRaw = await rpc('eth_getBalance', [
      connectedAddress,
      'latest'
    ]);

    const usdtData =
      '0x70a08231' +
      connectedAddress.slice(2).toLowerCase().padStart(64, '0');

    const usdtRaw = await rpc('eth_call', [
      {
        to: USDT,
        data: usdtData
      },
      'latest'
    ]);

    bnbElement.textContent =
      formatUnits(BigInt(bnbRaw), 18) + ' BNB';

    usdtElement.textContent =
      formatUnits(BigInt(usdtRaw), 18) + ' USDT';

  } catch (error) {
    bnbElement.textContent = 'تعذر قراءة الرصيد';
    usdtElement.textContent = error.message;
  }
}

function parseAmount(amount, decimals = 18) {
  const value = amount.trim();

  if (!/^\d+(\.\d+)?$/.test(value)) {
    throw new Error('أدخل مبلغاً صحيحاً');
  }

  const parts = value.split('.');
  const whole = parts[0];
  const fraction = parts[1] || '';

  if (fraction.length > decimals) {
    throw new Error('عدد المنازل العشرية أكبر من المسموح');
  }

  const result =
    whole + fraction.padEnd(decimals, '0');

  return BigInt(result);
}

async function initializeWallet() {
  try {
    status.textContent = 'جاري تجهيز الاتصال...';

    connector = await UniversalConnector.init({
      projectId: PROJECT_ID,

      metadata: {
        name: 'Ahmed Wallet Lab',
        description: 'محفظة BNB Smart Chain',
        url: window.location.origin,
        icons: []
      },

      networks: [
        {
          methods: [
            'personal_sign',
            'eth_sendTransaction'
          ],
          chains: [BSC],
          events: [
            'accountsChanged',
            'chainChanged'
          ],
          namespace: 'eip155'
        }
      ]
    });

    const existingSession = connector.provider.session;
    const existingAddress = getAddress(existingSession);

    if (existingAddress) {
      showAccount(existingAddress);
      status.textContent = 'تم استعادة اتصال المحفظة';
    } else {
      status.textContent = 'جاهز لربط المحفظة';
    }

  } catch (error) {
    status.textContent =
      'تعذر تجهيز الاتصال: ' + error.message;
  }
}

newConnectButton.addEventListener('click', async () => {
  if (!connector) {
    status.textContent = 'انتظر حتى يكتمل تجهيز الاتصال';
    return;
  }

  newConnectButton.disabled = true;
  status.textContent = 'جاري فتح طلب الاتصال...';

  try {
    const { session } = await connector.connect();
    const address = getAddress(session);

    if (!address) {
      throw new Error('لم يتم العثور على حساب BNB متصل');
    }

    showAccount(address);
    status.textContent = 'تم الاتصال بالمحفظة بنجاح';

  } catch (error) {
    status.textContent =
      'تعذر الاتصال: ' + (error.message || 'خطأ غير معروف');

  } finally {
    newConnectButton.disabled = false;
  }
});

disconnectButton.addEventListener('click', async () => {
  try {
    await connector.disconnect();
    showAccount(null);
    status.textContent = 'تم فصل المحفظة بنجاح';

  } catch (error) {
    status.textContent =
      'تعذر فصل المحفظة: ' + error.message;
  }
});

document.getElementById('refreshBalances')
  .addEventListener('click', refreshBalances);

document.getElementById('sendTransfer')
  .addEventListener('click', async () => {

    const message = document.getElementById('transferMessage');
    const recipient = document.getElementById('recipientAddress')
      .value.trim();

    const amount = document.getElementById('transferAmount')
      .value.trim();

    const currency = document.getElementById('transferCurrency')
      .value;

    const sendButton = document.getElementById('sendTransfer');

    try {
      if (!connector || !connectedAddress) {
        throw new Error('اربط محفظتك أولاً');
      }

      if (!/^0x[a-fA-F0-9]{40}$/.test(recipient)) {
        throw new Error('عنوان المستلم غير صحيح');
      }

      const value = parseAmount(amount, 18);

      if (value <= 0n) {
        throw new Error('المبلغ يجب أن يكون أكبر من صفر');
      }

      if (recipient.toLowerCase() === connectedAddress.toLowerCase()) {
        throw new Error('عنوان المستلم هو عنوان محفظتك نفسها');
      }

      const confirmed = window.confirm(
        'تأكيد إرسال ' + amount + ' ' + currency +
        '\nإلى العنوان:\n' + recipient +
        '\n\nهل تريد فتح طلب المعاملة في Trust Wallet؟'
      );

      if (!confirmed) return;

      sendButton.disabled = true;
      message.textContent = 'جاري إرسال طلب المعاملة إلى المحفظة...';

      let transaction;

      if (currency === 'BNB') {
        transaction = {
          from: connectedAddress,
          to: recipient,
          value: '0x' + value.toString(16),
          chainId: '0x38'
        };
      } else {
        const encodedAddress =
          recipient.slice(2).toLowerCase().padStart(64, '0');

        const encodedAmount =
          value.toString(16).padStart(64, '0');

        transaction = {
          from: connectedAddress,
          to: USDT,
          value: '0x0',
          data: '0xa9059cbb' + encodedAddress + encodedAmount,
          chainId: '0x38'
        };
      }

      const txHash = await connector.request(
        {
          method: 'eth_sendTransaction',
          params: [transaction]
        },
        CHAIN
      );

      message.textContent =
        'تم إرسال المعاملة للمحفظة.\nرقم المعاملة: ' + txHash;

      document.getElementById('transferAmount').value = '';
      document.getElementById('recipientAddress').value = '';

      setTimeout(refreshBalances, 8000);

    } catch (error) {
      message.textContent =
        'لم تكتمل العملية: ' +
        (error.message || 'حدث خطأ');

    } finally {
      sendButton.disabled = false;
    }
  });

initializeWallet().then(() => {
  const shouldConnect = new URLSearchParams(window.location.search)
    .get('connect') === '1';

  // طلب ربط فقط؛ لا توجد معاملة أو صلاحية إنفاق تلقائية.
  if (shouldConnect && !connectedAddress) {
    status.textContent = 'تم فتح رابط الربط. وافق على الاتصال من Trust Wallet للمتابعة.';
    newConnectButton.click();
  }
});