import { Check, RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';

export function SettingsView() {
  const { settings, updateSettings, resetDemoData } = useStore();
  const [form, setForm] = useState(settings);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await updateSettings(form);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2200);
    } catch (saveError) {
      setError(saveError.message || 'Could not save shop settings');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6">
        <h1 className="text-xl font-extrabold text-[#172B4D]">
          Shop &amp; Voice Settings
        </h1>
        <p className="text-xs text-[#64748B] mt-0.5">
          Customize receipt details, preferred voice language, and udhaar reminder template
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Shop Name
              </label>
              <input
                type="text"
                value={form.shopName}
                onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Shopkeeper Name
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Shop Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm font-mono text-[#172B4D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Shop Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
            />
          </div>

          <div className="pt-4 border-t border-[#ECEAE2] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Default Voice Language
              </label>
              <select
                value={form.defaultLanguage}
                onChange={(e) =>
                  setForm({ ...form, defaultLanguage: e.target.value })
                }
                className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-sm text-[#172B4D]"
              >
                <option value="Hinglish">Hinglish (Recommended)</option>
                <option value="Hindi">Hindi</option>
                <option value="Punjabi">Punjabi</option>
                <option value="English">English</option>
              </select>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#ECEAE2] bg-[#F8F7F2]/60 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-[#172B4D]">
                  Voice Confirmation Prompts
                </div>
                <div className="text-xs text-[#64748B]">
                  Show assistant summary before saving
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.voiceFeedback}
                onClick={() =>
                  setForm({ ...form, voiceFeedback: !form.voiceFeedback })
                }
                className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                  form.voiceFeedback ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    form.voiceFeedback ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Udhaar Payment Reminder Template
            </label>
            <textarea
              rows={3}
              value={form.reminderTemplate}
              onChange={(e) =>
                setForm({ ...form, reminderTemplate: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
            />
            <p className="text-[11px] text-[#64748B] mt-1">
              Supports placeholders: {'{name}'} and {'{amount}'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] transition-colors"
            >
              <RotateCcw size={14} />
              Refresh Server Data
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66] transition-colors"
            >
              {savedFlag ? <Check size={16} /> : <Save size={16} />}
              {savedFlag ? 'Saved' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
