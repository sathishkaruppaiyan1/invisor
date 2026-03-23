import React, { useState } from 'react';
import Layout from '../components/Layout';
import { Plus, Table as TableIcon, Trash2, Box, BarChart3 } from 'lucide-react';
import { useInventoryStore } from '../store/useInventoryStore';
import { cn } from '../utils/cn';

const Racks: React.FC = () => {
  const { racks, addRack, deleteRack } = useInventoryStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCapacity, setNewCapacity] = useState(500);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    addRack(newName, newCapacity);
    setNewName('');
    setIsAdding(false);
  };

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Rack Management</h1>
            <p className="text-muted-foreground mt-1">Organize your warehouse locations and monitor capacity.</p>
          </div>
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <Plus size={20} />
            Create New Rack
          </button>
        </div>

        {isAdding && (
          <form onSubmit={handleAdd} className="bg-card border border-primary/30 p-6 rounded-2xl shadow-xl animate-in slide-in-from-top-4 duration-300 flex flex-wrap gap-4 items-end">
            <div className="space-y-2 flex-1 min-w-[200px]">
              <label className="text-xs font-bold uppercase text-muted-foreground">Rack Name</label>
              <input 
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. R3-B"
                className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2 w-40">
              <label className="text-xs font-bold uppercase text-muted-foreground">Max Capacity</label>
              <input 
                type="number"
                value={newCapacity}
                onChange={(e) => setNewCapacity(Number(e.target.value))}
                className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex gap-2">
              <button 
                type="button" 
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground font-medium"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-6 py-2 rounded-xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20"
              >
                Save Rack
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {racks.map((rack) => (
            <div key={rack.id} className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-all group overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  onClick={() => deleteRack(rack.id)}
                  className="p-2 text-muted-foreground hover:text-rose-500 bg-secondary/80 rounded-lg backdrop-blur-sm"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 rounded-xl bg-primary/10 text-primary">
                  <TableIcon size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{rack.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <Box size={12} />
                    {rack.itemCount} items stored
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Capacity Usage</span>
                  <span className="font-bold">{Math.round((rack.itemCount / rack.capacity) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden border border-border/50">
                  <div 
                    className={cn(
                      "h-full transition-all duration-1000",
                      (rack.itemCount / rack.capacity) > 0.9 ? "bg-rose-500" : (rack.itemCount / rack.capacity) > 0.7 ? "bg-amber-500" : "bg-emerald-500"
                    )} 
                    style={{ width: `${Math.min((rack.itemCount / rack.capacity) * 100, 100)}%` }} 
                  />
                </div>
                <div className="flex justify-between text-[10px] text-muted-foreground font-medium">
                  <span>0 Items</span>
                  <span>{rack.capacity} Max</span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-border flex justify-between items-center">
                 <button className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
                   <BarChart3 size={14} />
                   View Analytics
                 </button>
                 <span className="text-[10px] bg-secondary px-2 py-1 rounded-md text-muted-foreground font-mono">
                   ID: {rack.id.toUpperCase()}
                 </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Racks;
