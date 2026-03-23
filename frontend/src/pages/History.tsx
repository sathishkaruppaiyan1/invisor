import React from 'react';
import Layout from '../components/Layout';
import { useInventoryStore } from '../store/useInventoryStore';

const History: React.FC = () => {
  const { history, refreshHistory } = useInventoryStore();

  React.useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stock History</h1>
          <p className="text-muted-foreground mt-1">Recent stock additions, reductions, and corrections.</p>
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-secondary/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Product</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Action</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.map((row) => (
                <tr key={row.id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium">{row.productName}</td>
                  <td className="px-6 py-4 text-xs font-mono">{row.action}</td>
                  <td className="px-6 py-4 text-sm">{row.quantity > 0 ? `+${row.quantity}` : row.quantity}</td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">{row.time}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-muted-foreground" colSpan={4}>
                    No stock history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
};

export default History;

