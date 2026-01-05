import React, { useState, useEffect } from 'react';
import { FileText, Share2, Search, RefreshCw } from 'lucide-react';
import ShareFormModal from './ShareFormModal';

export default function FormsDashboard({ erpnextUrl, apiKey, apiSecret }) {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sharingForm, setSharingForm] = useState(null);

  useEffect(() => {
    loadForms();
  }, []);

  const loadForms = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/forms', {
        headers: {
          'Authorization': `token ${apiKey}:${apiSecret}`,
          'x-erpnext-url': `${erpnextUrl}|||${apiKey}:${apiSecret}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setForms(data);
      }
    } catch (error) {
      console.error('Failed to load forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const allForms = forms;
  const sharedForms = forms.filter(f => f.is_shared_with_me);
  const unsharedForms = forms.filter(f => !f.is_shared_with_me && f.shared_count === 0);

  const getFilteredForms = () => {
    let filtered = allForms;

    if (activeTab === 'shared') {
      filtered = sharedForms;
    } else if (activeTab === 'unshared') {
      filtered = unsharedForms;
    }

    return filtered.filter(f =>
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.doctype && f.doctype.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  const filteredForms = getFilteredForms();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Forms Sharing</h1>
            <p className="text-sm text-gray-600">
              Manage form access for mobile app users
            </p>
          </div>
          <button
            onClick={loadForms}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 hover:bg-gray-50 rounded-lg font-medium transition"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border-b border-blue-200 px-6 py-3">
        <p className="text-sm text-blue-800">
          📋 Forms are created in ERPNext. Use this dashboard to share them with mobile app users.
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b px-6">
        <div className="flex space-x-6">
          <button
            onClick={() => setActiveTab('all')}
            className={`py-3 px-2 border-b-2 font-medium transition ${
              activeTab === 'all'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-800'
            }`}
          >
            All Forms ({allForms.length})
          </button>
          <button
            onClick={() => setActiveTab('shared')}
            className={`py-3 px-2 border-b-2 font-medium transition ${
              activeTab === 'shared'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-800'
            }`}
          >
            Shared ({sharedForms.length})
          </button>
          <button
            onClick={() => setActiveTab('unshared')}
            className={`py-3 px-2 border-b-2 font-medium transition ${
              activeTab === 'unshared'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-800'
            }`}
          >
            Not Shared ({unsharedForms.length})
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white px-6 py-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search forms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Forms List */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-600">Loading forms from ERPNext...</p>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-600 font-medium mb-2">
              {searchQuery ? 'No forms found' : 'No forms available'}
            </p>
            <p className="text-sm text-gray-500">
              {searchQuery ? 'Try a different search term' : 'Create forms in ERPNext first'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredForms.map((form) => (
              <div key={form.id} className="bg-white border rounded-lg p-5 hover:shadow-md transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{form.name}</h3>
                      <p className="text-xs text-gray-500">{form.doctype}</p>
                    </div>
                  </div>
                </div>

                {form.description && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{form.description}</p>
                )}

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="text-xs text-gray-500">
                    {form.shared_count > 0 ? (
                      <span className="flex items-center space-x-1">
                        <Share2 className="w-3 h-3" />
                        <span>Shared with {form.shared_count} user{form.shared_count !== 1 ? 's' : ''}</span>
                      </span>
                    ) : (
                      <span>Not shared</span>
                    )}
                  </div>

                  <button
                    onClick={() => setSharingForm(form)}
                    className="flex items-center space-x-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Share Modal */}
      {sharingForm && (
        <ShareFormModal
          formId={sharingForm.id}
          formName={sharingForm.name}
          erpnextUrl={erpnextUrl}
          apiKey={apiKey}
          apiSecret={apiSecret}
          onClose={() => {
            setSharingForm(null);
            loadForms(); // Refresh to show updated share counts
          }}
        />
      )}
    </div>
  );
}
