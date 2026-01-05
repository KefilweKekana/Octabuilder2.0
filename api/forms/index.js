// API endpoint for fetching forms from ERPNext
// GET /api/forms - Get all forms from ERPNext with sharing status
// Forms are created in ERPNext directly, this API only fetches and shows sharing status

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { authorization } = req.headers;
  if (!authorization) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const [erpnextUrl, credentials] = req.headers['x-erpnext-url']?.split('|||') || [];
  if (!erpnextUrl || !credentials) {
    return res.status(400).json({ error: 'Missing ERPNext configuration' });
  }

  try {
    const currentUser = await getCurrentUser(erpnextUrl, authorization);

    if (req.method === 'GET') {
      const forms = await getAllFormsFromERPNext(erpnextUrl, authorization, currentUser);
      return res.status(200).json(forms);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Forms API error:', error);
    return res.status(500).json({ error: error.message });
  }
}

async function getCurrentUser(erpnextUrl, authorization) {
  const response = await fetch(`${erpnextUrl}/api/method/frappe.auth.get_logged_user`, {
    headers: { Authorization: authorization }
  });
  const data = await response.json();
  return data.message;
}

async function getAllFormsFromERPNext(erpnextUrl, authorization, currentUser) {
  // Fetch ALL forms from ERPNext (not filtered - shows all forms in the system)
  const formsResponse = await fetch(
    `${erpnextUrl}/api/resource/Mobile Form Config?fields=["*"]&limit_page_length=500`,
    { headers: { Authorization: authorization } }
  );

  if (!formsResponse.ok) {
    throw new Error('Failed to fetch forms from ERPNext');
  }

  const formsData = await formsResponse.json();
  const allForms = formsData.data || [];

  // Get all shares to determine which forms are shared with whom
  const sharesResponse = await fetch(
    `${erpnextUrl}/api/resource/Mobile Form Share?fields=["*"]&limit_page_length=500`,
    { headers: { Authorization: authorization } }
  );

  const sharesData = await sharesResponse.json();
  const allShares = sharesData.data || [];

  // Create a map of form_id -> array of shares
  const sharesByForm = {};
  allShares.forEach(share => {
    if (!sharesByForm[share.form_id]) {
      sharesByForm[share.form_id] = [];
    }
    sharesByForm[share.form_id].push({
      shared_with: share.shared_with,
      permission: share.permission,
      shared_by: share.shared_by,
      shared_at: share.creation
    });
  });

  // Format forms with sharing information
  return allForms.map(form => ({
    id: form.name,
    name: form.form_name || form.name,
    description: form.description || '',
    doctype: form.doctype_link || form.doctype,
    icon: form.icon || 'file-text',
    owner: form.owner,
    created_at: form.creation,
    modified_at: form.modified,
    shares: sharesByForm[form.name] || [],
    shared_count: (sharesByForm[form.name] || []).length,
    is_shared_with_me: (sharesByForm[form.name] || []).some(s => s.shared_with === currentUser)
  }));
}
