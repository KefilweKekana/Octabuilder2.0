// API endpoint for mobile app to get assigned forms
// GET /api/mobile/assigned-forms

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { authorization } = req.headers;
  const [erpnextUrl] = req.headers['x-erpnext-url']?.split('|||') || [];

  if (!authorization || !erpnextUrl) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'GET') {
      const currentUser = await getCurrentUser(erpnextUrl, authorization);

      // Get forms owned by user
      const ownedResponse = await fetch(
        `${erpnextUrl}/api/resource/Mobile Form Config?filters=[["owner","=","${currentUser}"]]&fields=["*"]`,
        { headers: { Authorization: authorization } }
      );
      const ownedData = await ownedResponse.json();
      const ownedForms = ownedData.data || [];

      // Get forms shared with user
      const sharedResponse = await fetch(
        `${erpnextUrl}/api/resource/Mobile Form Share?filters=[["shared_with","=","${currentUser}"]]&fields=["*"]`,
        { headers: { Authorization: authorization } }
      );
      const sharedData = await sharedResponse.json();
      const shares = sharedData.data || [];

      // Get form configs for shared forms
      const sharedForms = await Promise.all(
        shares.map(async (share) => {
          try {
            const formResponse = await fetch(
              `${erpnextUrl}/api/resource/Mobile Form Config/${share.form_id}`,
              { headers: { Authorization: authorization } }
            );
            const formData = await formResponse.json();
            return {
              ...formData.data,
              permission: share.permission
            };
          } catch (error) {
            console.error(`Failed to fetch form ${share.form_id}:`, error);
            return null;
          }
        })
      );

      const validSharedForms = sharedForms.filter(f => f !== null);

      // Format for mobile app
      const assignedForms = [
        ...ownedForms.map(f => ({
          form_id: f.name,
          form_name: f.form_name,
          description: f.description,
          doctype: f.doctype_link,
          icon: f.icon || 'file-text',
          permission: 'owner',
          fields_config: JSON.parse(f.fields_config || '[]'),
          sections_config: JSON.parse(f.sections_config || '[]')
        })),
        ...validSharedForms.map(f => ({
          form_id: f.name,
          form_name: f.form_name,
          description: f.description,
          doctype: f.doctype_link,
          icon: f.icon || 'file-text',
          permission: f.permission,
          fields_config: JSON.parse(f.fields_config || '[]'),
          sections_config: JSON.parse(f.sections_config || '[]')
        }))
      ];

      return res.status(200).json(assignedForms);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Assigned forms API error:', error);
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
