
import { UniversalConnector } from '@reown/appkit-universal-connector';

const PROJECT_ID = '54aca1491a58b81435aa4d3d4c27f647';

const bscMainnet = {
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

const app = document.createElement('div');

app.innerHTML = `
  <div style="
    max-width:500px;
    margin:30px auto;
    padding:25px;
    background:#151b2b;
    color:white;
    border-radius:18px;
    font-family:Arial,sans-serif;
    text-align:center;
  ">
    <h2>Ahmed Wallet Lab</h2>
    <p>اتصال المحفظة عبر WalletConnect</p>

    <button id="connectWallet" style="
      padding:14px 25px;
      background:#2878ff;
      color:white;
      border:0;
      border-radius:10px;
      cursor:pointer;
    ">ربط المحفظة</button>

    <p id="walletStatus">جاري تجهيز الاتصال...</p>
    <p id="walletAddress"></p>

    <button id="disconnectWallet" style="
      padding:12px 20px;
      background:#444;
      color:white;
      border:0;
      border-radius:10px;
      cursor:pointer;
      display:none;
    ">فصل المحفظة</button>
  </div>
`;

document.body.appendChild(app);

const status = document.getElementById('walletStatus');
const addressBox = document.getElementById('walletAddress');
const connectButton = document.getElementById('connectWallet');
const disconnectButton = document.getElementById('disconnectWallet');

let connector;

async function initializeWallet() {
  try {
    status.textContent = 'جاري تهيئة الاتصال...';

    connector = await UniversalConnector.init({
      projectId: PROJECT_ID,

      metadata: {
        name: 'Ahmed Wallet Lab',
        description: 'محفظة واتصال عبر BNB Smart Chain',
        url: window.location.origin,
        icons: ['https://ahmed253560.github.io/ahmed-wallet-lab/']
      },

      networks: [
        {
          methods: [
            'eth_sendTransaction',
            'personal_sign',
            'eth_signTypedData',
            'eth_signTypedData_v4'
          ],
          chains: [bscMainnet],
          events: [
            'accountsChanged',
            'chainChanged'
          ],
          namespace: 'eip155'
        }
      ]
    });

    status.textContent = 'جاهز للاتصال بالمحفظة';

  } catch (error) {
    status.textContent = 'تعذر تجهيز الاتصال: ' + error.message;
  }
}

connectButton.addEventListener('click', async () => {
  try {
    if (!connector) {
      status.textContent = 'انتظر تجهيز الاتصال أولاً';
      return;
    }

    status.textContent = 'افتح طلب الاتصال وامسح رمز QR';

    const result = await connector.connect();
    const session = result.session;

    const accounts = session?.namespaces?.eip155?.accounts || [];

    if (accounts.length === 0) {
      status.textContent = 'لم يتم العثور على حساب متصل';
      return;
    }

    const account = accounts[0];
    const walletAddress = account.split(':').pop();

    addressBox.textContent = 'عنوان المحفظة: ' + walletAddress;
    status.textContent = 'تم الاتصال بالمحفظة بنجاح';

    connectButton.style.display = 'none';
    disconnectButton.style.display = 'inline-block';

  } catch (error) {
    status.textContent = 'لم يكتمل الاتصال: ' + error.message;
  }
});

disconnectButton.addEventListener('click', async () => {
  try {
    await connector.disconnect();

    addressBox.textContent = '';
    status.textContent = 'تم فصل المحفظة';

    connectButton.style.display = 'inline-block';
    disconnectButton.style.display = 'none';

  } catch (error) {
    status.textContent = 'تعذر فصل الاتصال: ' + error.message;
  }
});

initializeWallet();
