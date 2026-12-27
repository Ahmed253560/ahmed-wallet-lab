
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

let connector = null;
let connectedAddress = null;

const connectButton = document.getElementById('connectBtn');
const status = document.getElementById('status');
const connectionState = document.getElementById('connectionState');

if (!connectButton || !status || !connectionState) {
  throw new Error('لم يتم العثور على عناصر الاتصال في الصفحة');
}

// مكان مستقل لعرض عنوان المحفظة المتصلة
const connectedBox = document.createElement('div');
connectedBox.id = 'connectedWalletAddress';
connectedBox.className = 'address-box';
connectedBox.style.display = 'none';
connectedBox.style.marginTop = '12px';
connectButton.insertAdjacentElement('afterend', connectedBox);

// استبدال الزر لإزالة مستمع الاتصال القديم
const newConnectButton = connectButton.cloneNode(true);
connectButton.replaceWith(newConnectButton);

const disconnectButton = document.createElement('button');
disconnectButton.textContent = 'فصل المحفظة';
disconnectButton.className = 'btn-copy';
disconnectButton.style.display = 'none';
connectedBox.insertAdjacentElement('afterend', disconnectButton);

function showAccount(account) {
  connectedAddress = account || null;
  window.ahmedConnectedAccount = connectedAddress;

  if (connectedAddress) {
    connectedBox.textContent =
      'المحفظة المتصلة: ' + connectedAddress;

    connectedBox.style.display = 'block';
    connectionState.textContent =
      'المحفظة متصلة على BNB Smart Chain';

    newConnectButton.textContent = 'المحفظة متصلة';
    disconnectButton.style.display = 'block';
  } else {
    connectedBox.textContent = '';
    connectedBox.style.display = 'none';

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

async function initializeWallet() {
  try {
    status.textContent = 'جاري تجهيز الاتصال...';

    connector = await UniversalConnector.init({
      projectId: PROJECT_ID,

      metadata: {
        name: 'Ahmed Wallet Lab',
        description: 'اتصال بمحفظة BNB Smart Chain',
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

initializeWallet();
