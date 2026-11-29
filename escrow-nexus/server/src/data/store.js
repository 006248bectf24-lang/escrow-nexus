const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = process.env.VERCEL ? '/tmp/escrow-data' : path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'marketplace.db.json');

function createInitialSeed() {
  const passwordHash = bcrypt.hashSync('Password123!', 10);
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();

  const users = [
    {
      id: 'usr_buyer_1',
      name: 'Zainab Tariq',
      email: 'buyer@escrownexus.dev',
      passwordHash,
      role: 'Buyer',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=ZT&backgroundColor=0284c7',
      createdAt: twoDaysAgo,
    },
    {
      id: 'usr_vendor_1',
      name: 'Hamza Siddiqui',
      email: 'vendor1@escrownexus.dev',
      passwordHash,
      role: 'Vendor',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=HS&backgroundColor=0ea5e9',
      kyc: {
        status: 'APPROVED',
        businessName: 'CyberCore Hardware Labs',
        taxId: 'PK-NTN-8841209',
        bankAccount: 'IBAN-PK36SCBL0000001123456702',
        stripeAccountId: 'acct_sandbox_cybercore_01',
        submittedAt: twoDaysAgo,
      },
      createdAt: twoDaysAgo,
    },
    {
      id: 'usr_vendor_2',
      name: 'Ayesha Malik',
      email: 'vendor2@escrownexus.dev',
      passwordHash,
      role: 'Vendor',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=AM&backgroundColor=0369a1',
      kyc: {
        status: 'APPROVED',
        businessName: 'NovaTech Peripherals',
        taxId: 'PK-NTN-7739104',
        bankAccount: 'IBAN-PK91MEZN0002310104591201',
        stripeAccountId: 'acct_sandbox_novatech_02',
        submittedAt: twoDaysAgo,
      },
      createdAt: twoDaysAgo,
    },
    {
      id: 'usr_vendor_3',
      name: 'Bilal Ahmed',
      email: 'vendor3@escrownexus.dev',
      passwordHash,
      role: 'Vendor',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=BA&backgroundColor=1e3a8a',
      kyc: {
        status: 'PENDING',
        businessName: 'Quantum Embedded Studio',
        taxId: 'PK-NTN-5520198',
        bankAccount: 'IBAN-PK44HABB0000991283746501',
        stripeAccountId: 'acct_sandbox_quantum_03',
        submittedAt: yesterday,
      },
      createdAt: yesterday,
    },
    {
      id: 'usr_admin_1',
      name: 'Nisar Ali',
      email: 'admin@escrownexus.dev',
      passwordHash,
      role: 'Admin',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=NA&backgroundColor=0f172a',
      createdAt: twoDaysAgo,
    },
  ];

  const products = [
    {
      id: 'prod_1',
      vendorId: 'usr_vendor_1',
      name: 'Aegis X1 Developer Workstation',
      description: '14-core mobile workstation engineered for full-stack builds, Docker clusters, and local LLM inference with dual NVMe slots and aluminum chassis.',
      category: 'Workstations',
      priceMinor: 149900,
      stock: 14,
      rating: 4.9,
      reviewCount: 42,
      popularity: 98,
      images: ['/api/placeholder/workstation'],
      visualTheme: { icon: 'Laptop', accent: '#0ea5e9', badge: 'Flagship' },
      variants: { colors: ['Obsidian Slate', 'Cyber Silver'], sizes: ['16GB / 1TB', '32GB / 2TB'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: twoDaysAgo,
    },
    {
      id: 'prod_2',
      vendorId: 'usr_vendor_1',
      name: 'NetPulse 10G Managed PoE+ Switch',
      description: '8-port multi-gigabit Layer-3 managed switch with SFP+ fiber uplinks, VLAN isolation, and real-time packet telemetry.',
      category: 'Networking',
      priceMinor: 32900,
      stock: 22,
      rating: 4.8,
      reviewCount: 29,
      popularity: 87,
      images: ['/api/placeholder/networking'],
      visualTheme: { icon: 'Network', accent: '#38bdf8', badge: 'Enterprise' },
      variants: { colors: ['Matte Black'], sizes: ['8-Port', '16-Port'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: twoDaysAgo,
    },
    {
      id: 'prod_3',
      vendorId: 'usr_vendor_1',
      name: 'Sentinel Hardware Security Key Pro',
      description: 'FIDO2 / WebAuthn USB-C + NFC cryptographic token with tamper-proof secure element for zero-trust SSH and Git signing.',
      category: 'Cybersecurity',
      priceMinor: 6900,
      stock: 58,
      rating: 4.9,
      reviewCount: 114,
      popularity: 95,
      images: ['/api/placeholder/security'],
      visualTheme: { icon: 'ShieldCheck', accent: '#22d3ee', badge: 'Top Rated' },
      variants: { colors: ['Titanium Blue', 'Stealth Black'], sizes: ['USB-C + NFC', 'USB-A + NFC'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: twoDaysAgo,
    },
    {
      id: 'prod_4',
      vendorId: 'usr_vendor_2',
      name: 'Vortex 75% Gasket Mechanical Keyboard',
      description: 'Hot-swappable CNC aluminum mechanical keyboard with QMK/VIA firmware, south-facing RGB, and lubricated linear switches.',
      category: 'Peripherals',
      priceMinor: 16500,
      stock: 31,
      rating: 4.7,
      reviewCount: 64,
      popularity: 91,
      images: ['/api/placeholder/keyboard'],
      visualTheme: { icon: 'Keyboard', accent: '#0ea5e9', badge: 'Bestseller' },
      variants: { colors: ['Midnight Cyan', 'Carbon Gray'], sizes: ['Tactile Brown', 'Linear Red'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: yesterday,
    },
    {
      id: 'prod_5',
      vendorId: 'usr_vendor_2',
      name: 'SiliconForge RISC-V Dev Kit',
      description: 'Dual-core RISC-V + FPGA prototyping board with PCIe Gen3, Gigabit Ethernet, GPIO headers, and onboard JTAG debugger.',
      category: 'Embedded Systems',
      priceMinor: 11900,
      stock: 19,
      rating: 4.8,
      reviewCount: 37,
      popularity: 84,
      images: ['/api/placeholder/embedded'],
      visualTheme: { icon: 'Cpu', accent: '#38bdf8', badge: 'Lab Ready' },
      variants: { colors: ['Ocean PCB'], sizes: ['Standard Kit', 'Pro Kit + Enclosure'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: yesterday,
    },
    {
      id: 'prod_6',
      vendorId: 'usr_vendor_2',
      name: 'Spectra 34" Curved Ultrawide Monitor',
      description: 'WQHD 144Hz IPS panel with 99% DCI-P3 color accuracy, 90W USB-C power delivery, and built-in KVM switch for dual setups.',
      category: 'Workstations',
      priceMinor: 54900,
      stock: 9,
      rating: 4.9,
      reviewCount: 51,
      popularity: 93,
      images: ['/api/placeholder/monitor'],
      visualTheme: { icon: 'Monitor', accent: '#0284c7', badge: 'Limited Stock' },
      variants: { colors: ['Matte Black'], sizes: ['34-inch WQHD'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: yesterday,
    },
    {
      id: 'prod_7',
      vendorId: 'usr_vendor_1',
      name: 'PacketHawk Wi-Fi 7 Tri-Band Analyzer',
      description: 'Portable spectrum analyzer and packet capture adapter supporting 6GHz monitor mode and automated rogue-AP detection.',
      category: 'Cybersecurity',
      priceMinor: 21500,
      stock: 12,
      rating: 4.6,
      reviewCount: 18,
      popularity: 79,
      images: ['/api/placeholder/wifihawk'],
      visualTheme: { icon: 'Radar', accent: '#06b6d4', badge: 'Pro Tool' },
      variants: { colors: ['Anodized Blue'], sizes: ['Single Antenna', 'Dual High-Gain'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: now,
    },
    {
      id: 'prod_8',
      vendorId: 'usr_vendor_2',
      name: 'Precision Logic Analyzer 16-Ch',
      description: '500MS/s USB-C digital logic analyzer with SPI, I2C, UART, and CAN bus protocol decoders for embedded debugging.',
      category: 'Embedded Systems',
      priceMinor: 13900,
      stock: 0,
      rating: 4.7,
      reviewCount: 23,
      popularity: 74,
      images: ['/api/placeholder/logic'],
      visualTheme: { icon: 'Activity', accent: '#38bdf8', badge: 'Restocking' },
      variants: { colors: ['Slate'], sizes: ['16-Channel'] },
      status: 'ACTIVE',
      flagged: false,
      createdAt: now,
    },
  ];

  const orders = [
    {
      id: 'ord_1001',
      checkoutGroupId: 'chk_9001',
      buyerId: 'usr_buyer_1',
      vendorId: 'usr_vendor_1',
      paymentIntentId: 'pi_sandbox_9001',
      items: [
        {
          productId: 'prod_3',
          name: 'Sentinel Hardware Security Key Pro',
          variant: 'Titanium Blue / USB-C + NFC',
          quantity: 2,
          unitPriceMinor: 6900,
        },
      ],
      subtotalMinor: 13800,
      platformFeeMinor: 690,
      vendorNetMinor: 13110,
      status: 'SHIPPED',
      escrowStatus: 'HELD',
      trackingNumber: 'TCS-PK-9928410',
      shippingAddress: 'House 14, Street 7, Sector F-10/3, Islamabad',
      disputeReason: null,
      stateHistory: [
        { from: 'NONE', to: 'PENDING', actor: { id: 'usr_buyer_1', role: 'Buyer', name: 'Zainab Tariq' }, note: 'Order created at checkout', timestamp: twoDaysAgo },
        { from: 'PENDING', to: 'PAID', actor: { id: 'system', role: 'Webhook', name: 'Stripe Webhook' }, note: 'Payment captured into platform escrow', timestamp: twoDaysAgo },
        { from: 'PAID', to: 'SHIPPED', actor: { id: 'usr_vendor_1', role: 'Vendor', name: 'Hamza Siddiqui' }, note: 'Dispatched via TCS Express (TCS-PK-9928410)', timestamp: yesterday },
      ],
      createdAt: twoDaysAgo,
      updatedAt: yesterday,
    },
    {
      id: 'ord_1002',
      checkoutGroupId: 'chk_9002',
      buyerId: 'usr_buyer_1',
      vendorId: 'usr_vendor_2',
      paymentIntentId: 'pi_sandbox_9002',
      items: [
        {
          productId: 'prod_4',
          name: 'Vortex 75% Gasket Mechanical Keyboard',
          variant: 'Midnight Cyan / Linear Red',
          quantity: 1,
          unitPriceMinor: 16500,
        },
      ],
      subtotalMinor: 16500,
      platformFeeMinor: 825,
      vendorNetMinor: 15675,
      status: 'DELIVERED',
      escrowStatus: 'RELEASED',
      trackingNumber: 'LEOP-PK-441209',
      shippingAddress: 'House 14, Street 7, Sector F-10/3, Islamabad',
      disputeReason: null,
      stateHistory: [
        { from: 'NONE', to: 'PENDING', actor: { id: 'usr_buyer_1', role: 'Buyer', name: 'Zainab Tariq' }, note: 'Order created at checkout', timestamp: twoDaysAgo },
        { from: 'PENDING', to: 'PAID', actor: { id: 'system', role: 'Webhook', name: 'Stripe Webhook' }, note: 'Payment captured into platform escrow', timestamp: twoDaysAgo },
        { from: 'PAID', to: 'SHIPPED', actor: { id: 'usr_vendor_2', role: 'Vendor', name: 'Ayesha Malik' }, note: 'Dispatched via Leopards Courier', timestamp: yesterday },
        { from: 'SHIPPED', to: 'DELIVERED', actor: { id: 'usr_buyer_1', role: 'Buyer', name: 'Zainab Tariq' }, note: 'Buyer confirmed delivery; escrow released', timestamp: now },
      ],
      createdAt: twoDaysAgo,
      updatedAt: now,
    },
    {
      id: 'ord_1003',
      checkoutGroupId: 'chk_9003',
      buyerId: 'usr_buyer_1',
      vendorId: 'usr_vendor_1',
      paymentIntentId: 'pi_sandbox_9003',
      items: [
        {
          productId: 'prod_2',
          name: 'NetPulse 10G Managed PoE+ Switch',
          variant: 'Matte Black / 8-Port',
          quantity: 1,
          unitPriceMinor: 32900,
        },
      ],
      subtotalMinor: 32900,
      platformFeeMinor: 1645,
      vendorNetMinor: 31255,
      status: 'DISPUTED',
      escrowStatus: 'FROZEN',
      trackingNumber: 'TCS-PK-8812031',
      shippingAddress: 'House 14, Street 7, Sector F-10/3, Islamabad',
      disputeReason: 'Package arrived with dented SFP+ cage; requesting partial or full refund.',
      stateHistory: [
        { from: 'NONE', to: 'PENDING', actor: { id: 'usr_buyer_1', role: 'Buyer', name: 'Zainab Tariq' }, note: 'Order created', timestamp: twoDaysAgo },
        { from: 'PENDING', to: 'PAID', actor: { id: 'system', role: 'Webhook', name: 'Stripe Webhook' }, note: 'Payment held in escrow', timestamp: twoDaysAgo },
        { from: 'PAID', to: 'SHIPPED', actor: { id: 'usr_vendor_1', role: 'Vendor', name: 'Hamza Siddiqui' }, note: 'Shipped', timestamp: yesterday },
        { from: 'SHIPPED', to: 'DISPUTED', actor: { id: 'usr_buyer_1', role: 'Buyer', name: 'Zainab Tariq' }, note: 'Buyer opened refund dispute', timestamp: now },
      ],
      createdAt: twoDaysAgo,
      updatedAt: now,
    },
  ];

  const payouts = [
    {
      id: 'pay_5001',
      orderId: 'ord_1002',
      vendorId: 'usr_vendor_2',
      amountMinor: 15675,
      platformFeeMinor: 825,
      status: 'APPROVED',
      destinationAccount: 'acct_sandbox_novatech_02',
      createdAt: now,
      processedAt: now,
    },
  ];

  const ledger = [
    {
      id: 'ldg_1',
      orderId: 'ord_1001',
      type: 'ESCROW_HOLD',
      amountMinor: 13800,
      feeMinor: 690,
      netMinor: 13110,
      actorId: 'usr_buyer_1',
      description: 'Escrow hold for Order #ord_1001 (CyberCore Hardware Labs)',
      timestamp: twoDaysAgo,
    },
    {
      id: 'ldg_2',
      orderId: 'ord_1002',
      type: 'ESCROW_HOLD',
      amountMinor: 16500,
      feeMinor: 825,
      netMinor: 15675,
      actorId: 'usr_buyer_1',
      description: 'Escrow hold for Order #ord_1002 (NovaTech Peripherals)',
      timestamp: twoDaysAgo,
    },
    {
      id: 'ldg_3',
      orderId: 'ord_1002',
      type: 'ESCROW_RELEASE',
      amountMinor: 15675,
      feeMinor: 825,
      netMinor: 15675,
      actorId: 'usr_buyer_1',
      description: 'Escrow released to NovaTech Peripherals on delivery confirmation',
      timestamp: now,
    },
    {
      id: 'ldg_4',
      orderId: 'ord_1003',
      type: 'ESCROW_FREEZE',
      amountMinor: 32900,
      feeMinor: 1645,
      netMinor: 31255,
      actorId: 'usr_buyer_1',
      description: 'Escrow frozen pending admin dispute resolution for Order #ord_1003',
      timestamp: now,
    },
  ];

  return {
    users,
    products,
    orders,
    payouts,
    ledger,
    processedWebhookEvents: [],
    pendingWebhookIntents: {},
    jobLogs: [],
    searchIndex: products.map((p) => ({
      id: p.id,
      text: `${p.name} ${p.description} ${p.category}`.toLowerCase(),
      updatedAt: now,
    })),
  };
}

class Store {
  constructor() {
    this.data = null;
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(raw);
      } catch {
        this.data = createInitialSeed();
        this.save();
      }
    } else {
      this.data = createInitialSeed();
      this.save();
    }
  }

  get() {
    if (!this.data) this.init();
    return this.data;
  }

  save() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
  }

  resetForTests() {
    this.data = createInitialSeed();
  }
}

module.exports = new Store();