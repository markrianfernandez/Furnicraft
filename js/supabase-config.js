// ══════════════════════════════════════════════════════════════
//  FurniCraft — Supabase Configuration & Helper Module
//  Provides: supabase client, auth helpers, DB query wrappers
// ══════════════════════════════════════════════════════════════

const SUPABASE_URL = 'https://mrcdrcehbebvhayiinxn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1yY2RyY2VoYmVidmhheWlpbnhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU0OTIyMzQsImV4cCI6MjEwMTA2ODIzNH0.DHWZ-vTBwKB7jrCX-Jiw55hLJnHxRS5Yh37rsYgMv48';

// Initialize Supabase client (SDK loaded via CDN before this script)
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Auth Helpers ────────────────────────────────────────────────

/**
 * Sign up a new user with email + password.
 * Stores full_name and optional phone in user metadata.
 */
async function authSignUp({ email, password, fullName, phone = '' }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone }
    }
  });
  return { data, error };
}

/**
 * Sign in an existing user.
 */
async function authSignIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
}

/**
 * Sign out the current user.
 */
async function authSignOut() {
  const { error } = await supabase.auth.signOut();
  if (!error) {
    sessionStorage.clear();
    window.location.href = 'login.html';
  }
  return { error };
}

/**
 * Get the currently logged-in user session.
 */
async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

/**
 * Get the current user object (from active session).
 */
async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

/**
 * Get the current user's profile from the `profiles` table.
 */
async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
}

/**
 * Update the current user's profile.
 */
async function updateProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  return { data, error };
}

// ── Shop Helpers ─────────────────────────────────────────────────

/**
 * Fetch all verified/active shops.
 */
async function getShops() {
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .order('is_flagship', { ascending: false })
    .order('name');
  return { data, error };
}

/**
 * Get a single shop by ID.
 */
async function getShopById(shopId) {
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .eq('id', shopId)
    .single();
  return { data, error };
}

/**
 * Get the shop owned by the current user (if any).
 */
async function getMyShop(userId) {
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .eq('owner_id', userId)
    .maybeSingle();
  return { data, error };
}

/**
 * Create a new furniture shop for the current user.
 */
async function createShop(shopData) {
  const user = await getCurrentUser();
  if (!user) return { data: null, error: { message: 'Not authenticated' } };
  const { data, error } = await supabase
    .from('shops')
    .insert({ ...shopData, owner_id: user.id })
    .select()
    .single();
  return { data, error };
}

// ── Order Helpers ─────────────────────────────────────────────────

/**
 * Get all orders for the current customer.
 */
async function getMyOrders(userId) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      shops (id, name, address)
    `)
    .eq('customer_id', userId)
    .order('created_at', { ascending: false });
  return { data, error };
}

/**
 * Get all orders placed with the current user's shop.
 */
async function getShopOrders(shopId) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      profiles:customer_id (id, full_name, email, phone)
    `)
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false });
  return { data, error };
}

/**
 * Create a new order / proposal.
 */
async function createOrder(orderData) {
  const user = await getCurrentUser();
  if (!user) return { data: null, error: { message: 'Not authenticated' } };
  const { data, error } = await supabase
    .from('orders')
    .insert({ ...orderData, customer_id: user.id })
    .select()
    .single();
  return { data, error };
}

/**
 * Update an order's status or fields.
 */
async function updateOrder(orderId, updates) {
  const { data, error } = await supabase
    .from('orders')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .select()
    .single();
  return { data, error };
}

// ── Chat Helpers ──────────────────────────────────────────────────

/**
 * Fetch all chat messages for an order.
 */
async function getChatMessages(orderId) {
  const { data, error } = await supabase
    .from('chat_messages')
    .select(`
      *,
      sender:sender_id (full_name, avatar_url)
    `)
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });
  return { data, error };
}

/**
 * Send a chat message.
 */
async function sendChatMessage({ orderId, receiverId, content, attachmentUrl = null }) {
  const user = await getCurrentUser();
  if (!user) return { data: null, error: { message: 'Not authenticated' } };
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      order_id: orderId,
      sender_id: user.id,
      receiver_id: receiverId,
      content,
      attachment_url: attachmentUrl
    })
    .select()
    .single();
  return { data, error };
}

// ── Realtime Helpers ──────────────────────────────────────────────

/**
 * Subscribe to real-time order changes for a customer or shop.
 * @param {string} field - 'customer_id' or 'shop_id'
 * @param {string} id - UUID value to filter on
 * @param {Function} callback - called with (payload) on every change
 * @returns {RealtimeChannel} - call .unsubscribe() to clean up
 */
function subscribeToOrders(field, id, callback) {
  return supabase
    .channel('orders-realtime')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'orders',
      filter: `${field}=eq.${id}`
    }, callback)
    .subscribe();
}

/**
 * Subscribe to new chat messages for an order.
 * @param {string} orderId
 * @param {Function} callback
 * @returns {RealtimeChannel}
 */
function subscribeToChat(orderId, callback) {
  return supabase
    .channel(`chat-${orderId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'chat_messages',
      filter: `order_id=eq.${orderId}`
    }, callback)
    .subscribe();
}

// ── Auth State Guard ──────────────────────────────────────────────

/**
 * Require authentication — redirect to login if no session.
 * Call at top of any protected page.
 */
async function requireAuth(redirectTo = 'login.html') {
  const session = await getSession();
  if (!session) {
    window.location.href = redirectTo;
    return null;
  }
  return session;
}

/**
 * Listen for auth state changes (login/logout) across tabs.
 */
function onAuthChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}
