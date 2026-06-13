// --- State ---
let allNFTs = [];
let currentFilter = 'all';
let currentSearch = '';
let alchemyKey = localStorage.getItem('alchemyKey') || 'demo';

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('apiKeyInput').value = alchemyKey;

  // Tutup modal saat tekan Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.getElementById('modalOverlay').classList.remove('open');
    }
  });
});

// ===================================================
//  API Key
// ===================================================

function saveApiKey() {
  alchemyKey = document.getElementById('apiKeyInput').value.trim();
  localStorage.setItem('alchemyKey', alchemyKey);
  setStatus('connected', 'API Key disimpan: ' + alchemyKey.substring(0, 8) + '...');
}

// ===================================================
//  MetaMask
// ===================================================

async function connectMetaMask() {
  if (!window.ethereum) {
    setStatus('error', 'MetaMask tidak terdeteksi. Install MetaMask terlebih dahulu.');
    return;
  }
  try {
    setStatus('loading', 'Menghubungkan MetaMask...');
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    if (accounts[0]) {
      document.getElementById('addressInput').value = accounts[0];
      document.getElementById('mmBtn').textContent = '🦊 ' + short(accounts[0]);
      setStatus('connected', 'MetaMask terhubung: ' + accounts[0]);
      await loadNFTs();
    }
  } catch (e) {
    setStatus('error', 'Gagal menghubungkan MetaMask: ' + e.message);
  }
}

// ===================================================
//  Status Helper
// ===================================================

function setStatus(type, msg) {
  const dot = document.getElementById('statusDot');
  const txt = document.getElementById('statusText');
  dot.className = 'dot ' + type;
  txt.textContent = msg;
}

function short(addr) {
  return addr.slice(0, 6) + '...' + addr.slice(-4);
}

// ===================================================
//  Load & Fetch NFTs
// ===================================================

async function loadNFTs(refresh = false) {
  const addr = document.getElementById('addressInput').value.trim();
  if (!addr || !addr.startsWith('0x')) {
    setStatus('error', 'Masukkan alamat wallet yang valid (dimulai dengan 0x)');
    return;
  }

  setStatus('loading', 'Mengambil data NFT dari Sepolia...');
  showSkeletons();
  document.getElementById('statsRow').style.display = 'none';
  document.getElementById('filterBar').style.display = 'none';

  try {
    const nfts = await fetchNFTsAlchemy(addr);
    allNFTs = nfts;
    renderNFTs(allNFTs);
    updateStats(allNFTs);
    document.getElementById('statsRow').style.display = 'flex';
    document.getElementById('filterBar').style.display = 'flex';
    setStatus('connected', `Berhasil memuat ${nfts.length} NFT dari wallet ${short(addr)}`);
  } catch (e) {
    setStatus('error', 'Gagal: ' + e.message);
    document.getElementById('nftGrid').innerHTML = `
      <div class="empty-state">
        <div class="big-icon">⚠</div>
        <h3>Gagal Memuat NFT</h3>
        <p>${e.message}<br><br>Pastikan API Key Alchemy Anda benar dan wallet memiliki NFT di Sepolia.</p>
      </div>`;
  }
}

async function fetchNFTsAlchemy(address) {
  const baseUrl = `https://eth-sepolia.g.alchemy.com/nft/v3/${alchemyKey}`;
  const url = `${baseUrl}/getNFTsForOwner?owner=${address}&withMetadata=true&pageSize=100`;

  const resp = await fetch(url);
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: { message: resp.statusText } }));
    throw new Error(err.error?.message || `HTTP ${resp.status} — Periksa API Key Alchemy Anda`);
  }
  const data = await resp.json();

  const nfts = (data.ownedNfts || []).map(n => {
    const meta = n.raw?.metadata || {};
    const image = n.image?.cachedUrl || n.image?.originalUrl || meta.image || '';

    // Deteksi apakah NFT ini bersifat Dynamic
    const isDynamic = !!(
      meta.dynamic ||
      meta.dna ||
      n.raw?.tokenUri?.toLowerCase().includes('dynamic') ||
      (meta.attributes && meta.attributes.some(a =>
        a.trait_type?.toLowerCase() === 'dynamic' ||
        a.trait_type?.toLowerCase() === 'state' ||
        a.trait_type?.toLowerCase() === 'games' || // Ciri khas kartu MPL
        a.trait_type?.toLowerCase() === 'player'
      )) ||
      (n.contract?.name || '').toUpperCase().includes('MPL') // Deteksi koleksi MPL
    );

    return {
      contractAddress: n.contract?.address || '',
      tokenId: n.tokenId || '',
      name: n.name || n.contract?.name || `#${n.tokenId}`,
      collection: n.contract?.name || n.contract?.symbol || short(n.contract?.address || ''),
      description: meta.description || n.description || '',
      image: image,
      imageGateway: n.image?.cachedUrl || image,
      attributes: meta.attributes || [],
      tokenType: n.tokenType || 'ERC721',
      isDynamic,
      timeLastUpdated: n.timeLastUpdated || '',
      tokenUri: n.tokenUri || ''
    };
  });

  return nfts;
}

// ===================================================
//  Render
// ===================================================

function showSkeletons() {
  const grid = document.getElementById('nftGrid');
  grid.innerHTML = Array(8).fill('').map(() => `
    <div class="skeleton-card">
      <div class="skeleton skeleton-img"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text2"></div>
    </div>`).join('');
}

function renderNFTs(list) {
  const grid = document.getElementById('nftGrid');
  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="big-icon">🔍</div>
        <h3>Tidak ada NFT ditemukan</h3>
        <p>Wallet ini tidak memiliki NFT di jaringan Sepolia, atau coba filter yang berbeda.</p>
      </div>`;
    return;
  }
  grid.innerHTML = list.map((n, i) => `
    <div class="nft-card ${n.isDynamic ? 'dynamic' : ''}" onclick="openModal(${i})" data-index="${i}">
      <div class="nft-img-wrap">
        ${n.imageGateway
          ? `<img src="${n.imageGateway}" alt="${n.name}" onerror="this.style.display='none';this.nextSibling.style.display='flex'" loading="lazy" />`
          : ''}
        <div class="nft-img-placeholder" style="${n.imageGateway ? 'display:none' : ''}">🖼</div>
      </div>
      <div class="nft-body">
        <div class="nft-collection">${n.collection}</div>
        <div class="nft-name">${n.name}</div>
        <div class="nft-footer">
          <span class="nft-id">#${n.tokenId}</span>
          <span class="nft-chain">Sepolia</span>
        </div>
      </div>
    </div>`).join('');
}

function updateStats(list) {
  document.getElementById('statTotal').textContent = list.length;
  const cols = new Set(list.map(n => n.collection)).size;
  document.getElementById('statCollections').textContent = cols;
  const dyn = list.filter(n => n.isDynamic).length;
  document.getElementById('statDynamic').textContent = dyn;
}

// ===================================================
//  Filter & Search
// ===================================================

function filterNFTs(type, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = type;
  applyFilters();
}

function searchNFTs(val) {
  currentSearch = val.toLowerCase();
  applyFilters();
}

function applyFilters() {
  let list = [...allNFTs];
  if (currentFilter === 'dynamic') list = list.filter(n => n.isDynamic);
  if (currentFilter === 'image') list = list.filter(n => n.imageGateway);
  if (currentSearch) list = list.filter(n =>
    n.name.toLowerCase().includes(currentSearch) ||
    n.collection.toLowerCase().includes(currentSearch)
  );
  renderNFTs(list);
}

// ===================================================
//  Modal Detail
// ===================================================

async function openModal(idx) {
  const n = allNFTs[idx];
  if (!n) return;

  document.getElementById('mCollection').textContent = n.collection;
  document.getElementById('mName').textContent = n.name;
  document.getElementById('mDesc').textContent = n.description || 'Tidak ada deskripsi.';

  const img = document.getElementById('mImg');
  const ph = document.getElementById('mImgPlaceholder');
  if (n.imageGateway) {
    img.src = n.imageGateway;
    img.style.display = 'block';
    ph.style.display = 'none';
  } else {
    img.style.display = 'none';
    ph.style.display = 'flex';
  }

  // Render trait/atribut
  const traits = document.getElementById('mTraits');
  if (n.attributes && n.attributes.length) {
    traits.innerHTML = n.attributes.map(a => `
      <div class="trait-chip">
        <div class="trait-type">${a.trait_type || 'Trait'}</div>
        <div class="trait-val">${a.value}</div>
      </div>`).join('');
  } else {
    traits.innerHTML = '<p style="font-size:13px;color:var(--text3)">Tidak ada trait/atribut.</p>';
  }

  // Render metadata & link Etherscan
  const meta = document.getElementById('mMeta');
  const etherscanUrl = `https://sepolia.etherscan.io/token/${n.contractAddress}?a=${n.tokenId}`;
  meta.innerHTML = `
    <div class="meta-row" style="margin-top:12px; border:none; justify-content:center;">
      <button class="btn btn-primary" style="width:100%; justify-content:center;" onclick="forceLiveRead('${n.contractAddress}', '${n.tokenId}', ${idx})">
        ⚡ Force Live Sync (On-Chain)
      </button>
    </div>
    <div class="meta-row"><span class="meta-key">Token ID</span><span class="meta-val">#${n.tokenId}</span></div>
    <div class="meta-row"><span class="meta-key">Standard</span><span class="meta-val">${n.tokenType}</span></div>
    <div class="meta-row"><span class="meta-key">Contract</span><span class="meta-val"><a class="meta-link" href="https://sepolia.etherscan.io/address/${n.contractAddress}" target="_blank">${short(n.contractAddress)}</a></span></div>
    <div class="meta-row"><span class="meta-key">Jaringan</span><span class="meta-val">Ethereum Sepolia</span></div>
    <div class="meta-row"><span class="meta-key">Etherscan</span><span class="meta-val"><a class="meta-link" href="${etherscanUrl}" target="_blank">Lihat di Etherscan ↗</a></span></div>
    ${n.timeLastUpdated ? `<div class="meta-row"><span class="meta-key">Last Updated</span><span class="meta-val">${new Date(n.timeLastUpdated).toLocaleString('id-ID')}</span></div>` : ''}
  `;

  // Load riwayat transfer (async)
  const hist = document.getElementById('mHistory');
  hist.innerHTML = '<div class="history-title">Riwayat Transfer</div><p style="font-size:12px;color:var(--text3)">Memuat riwayat...</p>';
  document.getElementById('modalOverlay').classList.add('open');

  try {
    const history = await fetchTransferHistory(n.contractAddress, n.tokenId);
    if (history.length) {
      hist.innerHTML = '<div class="history-title">Riwayat Transfer</div>' +
        history.map(h => `
          <div class="history-item">
            <span class="history-event">${h.event}</span>
            <span class="history-addr" title="${h.from}">${h.from ? 'dari ' + short(h.from) : 'Mint'}</span>
            <span class="history-time">${h.time}</span>
          </div>`).join('');
    } else {
      hist.innerHTML = '<div class="history-title">Riwayat Transfer</div><p style="font-size:12px;color:var(--text3)">Belum ada riwayat transfer.</p>';
    }
  } catch (e) {
    hist.innerHTML = '<div class="history-title">Riwayat Transfer</div><p style="font-size:12px;color:var(--text3)">Tidak dapat memuat riwayat.</p>';
  }
}

async function fetchTransferHistory(contract, tokenId) {
  const resp = await fetch(`https://eth-sepolia.g.alchemy.com/v2/${alchemyKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1,
      method: 'alchemy_getAssetTransfers',
      params: [{
        contractAddresses: [contract],
        category: ['erc721', 'erc1155'],
        order: 'desc',
        maxCount: '0xa'
      }]
    })
  });
  if (!resp.ok) return [];

  const data = await resp.json();
  const transfers = (data.result?.transfers || []).filter(t =>
    t.erc721TokenId === ('0x' + parseInt(tokenId).toString(16)) || t.tokenId === tokenId
  );

  return transfers.map(t => ({
    event: t.from === '0x0000000000000000000000000000000000000000' ? 'MINT' : 'TRANSFER',
    from: t.from === '0x0000000000000000000000000000000000000000' ? null : t.from,
    to: t.to,
    time: t.metadata?.blockTimestamp
      ? new Date(t.metadata.blockTimestamp).toLocaleDateString('id-ID')
      : '—'
  }));
}

function closeModal(e) {
  if (e.target === document.getElementById('modalOverlay')) {
    document.getElementById('modalOverlay').classList.remove('open');
  }
}

// ===================================================
//  Live Sync (On-Chain)
// ===================================================

async function forceLiveRead(contractAddress, tokenId, index) {
  try {
    setStatus('loading', 'Mengambil data langsung dari Blockchain...');

    // Koneksi ke Node Ethereum via RPC Alchemy
    const provider = new ethers.providers.JsonRpcProvider(
      `https://eth-sepolia.g.alchemy.com/v2/${alchemyKey}`
    );
    const abi = ["function tokenURI(uint256) view returns (string)"];
    const contract = new ethers.Contract(contractAddress, abi, provider);

    // Baca tokenURI langsung dari Smart Contract (real-time)
    const liveUri = await contract.tokenURI(tokenId);
    const jsonBase64 = liveUri.split(",")[1];
    const decodedJson = JSON.parse(atob(jsonBase64));

    // Update data di memori aplikasi
    allNFTs[index].attributes = decodedJson.attributes;
    allNFTs[index].imageGateway = decodedJson.image;

    applyFilters();
    setStatus('connected', 'Live Sync berhasil! Klik kembali kartu untuk melihat data terbaru.');

    // Refresh modal dengan data baru
    document.getElementById('modalOverlay').classList.remove('open');
    setTimeout(() => openModal(index), 300);

  } catch (error) {
    console.error(error);
    setStatus('error', 'Gagal Live Sync: ' + error.message);
  }
}

async function syncAllDynamicNFTs() {
  const dynamicNFTs = allNFTs.filter(n => n.isDynamic);

  if (dynamicNFTs.length === 0) {
    setStatus('connected', 'Tidak ada dNFT yang perlu disinkronisasi.');
    return;
  }

  setStatus('loading', `Memulai Live Sync untuk ${dynamicNFTs.length} dNFT...`);
  let successCount = 0;

  for (let i = 0; i < allNFTs.length; i++) {
    if (allNFTs[i].isDynamic) {
      try {
        const provider = new ethers.providers.JsonRpcProvider(
          `https://eth-sepolia.g.alchemy.com/v2/${alchemyKey}`
        );
        const abi = ["function tokenURI(uint256) view returns (string)"];
        const contract = new ethers.Contract(allNFTs[i].contractAddress, abi, provider);

        const liveUri = await contract.tokenURI(allNFTs[i].tokenId);
        const jsonBase64 = liveUri.split(",")[1];
        const decodedJson = JSON.parse(atob(jsonBase64));

        allNFTs[i].attributes = decodedJson.attributes;
        allNFTs[i].imageGateway = decodedJson.image;
        successCount++;

        setStatus('loading', `Syncing... (${successCount}/${dynamicNFTs.length})`);
      } catch (e) {
        console.error(`Gagal sync NFT ID ${allNFTs[i].tokenId}:`, e);
      }
    }
  }

  applyFilters();
  setStatus('connected', `Selesai! Berhasil Live Sync ${successCount} dNFT.`);
}
