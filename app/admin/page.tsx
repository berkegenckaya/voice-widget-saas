'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Edit2, Save, X, Copy, Check } from 'lucide-react';

interface Customer {
  id: string;
  email: string;
  api_key: string;
  system_prompt: string;
  primary_color: string;
  created_at: string;
}

export default function AdminDashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ system_prompt: '', primary_color: '' });
  const [isCreating, setIsCreating] = useState(false);
  const [newForm, setNewForm] = useState({ email: '', system_prompt: '', primary_color: '#000000' });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/admin/customers');
      if (res.status === 401) {
        router.push('/admin/login');
        return;
      }
      const data = await res.json();
      setCustomers(data);
    } catch (error) {
      console.error('Failed to fetch', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      });
      if (res.ok) {
        setIsCreating(false);
        setNewForm({ email: '', system_prompt: '', primary_color: '#000000' });
        fetchCustomers();
      }
    } catch (error) {
      alert('Failed to create');
    }
  };

  const handleUpdate = async (id: string) => {
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...editForm }),
      });
      if (res.ok) {
        setEditingId(null);
        fetchCustomers();
      }
    } catch (error) {
      alert('Failed to update');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure?')) return;
    try {
      const res = await fetch(`/api/admin/customers?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchCustomers();
    } catch (error) {
      alert('Failed to delete');
    }
  };

  const startEditing = (customer: Customer) => {
    setEditingId(customer.id);
    setEditForm({ 
      system_prompt: customer.system_prompt, 
      primary_color: customer.primary_color 
    });
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-muted/30 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <Button onClick={() => setIsCreating(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Widget
          </Button>
        </div>

        {/* Create Form */}
        {isCreating && (
          <div className="bg-background border border-border rounded-xl p-6 mb-8 shadow-sm animate-in fade-in slide-in-from-top-4">
            <h2 className="text-lg font-semibold mb-4">Create New Widget</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  placeholder="Email"
                  required
                  value={newForm.email}
                  onChange={e => setNewForm({...newForm, email: e.target.value})}
                  className="px-3 py-2 rounded-md border border-input"
                />
                <input
                  placeholder="Primary Color"
                  type="color"
                  value={newForm.primary_color}
                  onChange={e => setNewForm({...newForm, primary_color: e.target.value})}
                  className="h-10 w-full rounded cursor-pointer border border-input"
                />
                <textarea
                  placeholder="System Prompt"
                  value={newForm.system_prompt}
                  onChange={e => setNewForm({...newForm, system_prompt: e.target.value})}
                  className="px-3 py-2 rounded-md border border-input col-span-1 md:col-span-3"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
                <Button type="submit">Create</Button>
              </div>
            </form>
          </div>
        )}

        {/* List */}
        <div className="grid gap-4">
          {customers.map(customer => (
            <div key={customer.id} className="bg-background border border-border rounded-xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
              <div className="flex-1 w-full">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-lg">{customer.email}</h3>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                    {customer.primary_color}
                  </span>
                  <div 
                    className="w-4 h-4 rounded-full border border-border" 
                    style={{ backgroundColor: customer.primary_color }}
                  />
                </div>
                
                <div className="flex items-center gap-2 mb-4">
                  <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-muted-foreground">
                    {customer.api_key}
                  </code>
                  <button onClick={() => copyToClipboard(customer.api_key, customer.id)} className="text-muted-foreground hover:text-foreground">
                    {copiedKey === customer.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>

                {editingId === customer.id ? (
                  <div className="space-y-3 mt-4 bg-muted/50 p-4 rounded-lg">
                    <textarea
                      value={editForm.system_prompt}
                      onChange={e => setEditForm({...editForm, system_prompt: e.target.value})}
                      className="w-full px-3 py-2 rounded-md border border-input text-sm min-h-[80px]"
                      placeholder="System Prompt"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={editForm.primary_color}
                        onChange={e => setEditForm({...editForm, primary_color: e.target.value})}
                        className="h-8 w-8 rounded cursor-pointer border border-input"
                      />
                      <span className="text-sm text-muted-foreground">Select Color</span>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                      <Button size="sm" onClick={() => handleUpdate(customer.id)}>Save Changes</Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {customer.system_prompt}
                  </p>
                )}
              </div>

              <div className="flex gap-2 self-end md:self-center">
                {editingId !== customer.id && (
                  <>
                    <Button size="icon" variant="outline" onClick={() => startEditing(customer)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="destructive" onClick={() => handleDelete(customer.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
