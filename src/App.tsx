import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  X, 
  Trash2, 
  Edit2, 
  ChevronRight, 
  Folder, 
  ChevronLeft,
  Search,
  Quote,
  FileText,
  Settings,
  Download,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Типы данных ---
interface Ingredient {
  id: string;
  name: string;
  amount: number;
  unit: 'г' | 'шт' | 'л';
  price: number;
}

interface Recipe {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  totalWeight: number;
  totalPieces: number;
  notes: string;
  ingredients: Ingredient[];
}

const CATEGORIES = [
  { value: 'cake', label: 'Торты' },
  { value: 'baking', label: 'Выпечка' },
  { value: 'dessert', label: 'Десерты' },
  { value: 'culinary', label: 'Кулинария' },
];

const formatCurrency = (val: number | undefined | null) => {
  if (val === undefined || val === null || isNaN(val)) {
    return (0).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
  }
  return val.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
};

const calculateCost = (ingredients: Ingredient[] = []) => {
  if (!ingredients || !Array.isArray(ingredients)) return 0;
  return ingredients.reduce((sum, ing) => {
    const a = Number(ing.amount) || 0;
    const p = Number(ing.price) || 0;
    switch (ing.unit) {
      case 'г': return sum + (a / 1000) * p;
      case 'л': return sum + a * p;
      case 'шт': return sum + (a / 10) * p;
      default: return sum + a * p;
    }
  }, 0);
};

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    try {
      const saved = localStorage.getItem('larisa_v15');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [activeCategory, setActiveCategory] = useState('all');
  const [activeSub, setActiveSub] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<{ type: 'list' | 'form' | 'detail' | 'edit' | 'settings'; id?: string }>({ type: 'list' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('larisa_v15', JSON.stringify(recipes));
  }, [recipes]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: recipes.length };
    CATEGORIES.forEach(cat => {
      counts[cat.value] = recipes.filter(r => r.category === cat.value).length;
    });
    return counts;
  }, [recipes]);

  const availableSubs = useMemo(() => {
    const filtered = recipes.filter(r => activeCategory === 'all' || r.category === activeCategory);
    const subs = new Set(filtered.map(r => r.subcategory).filter(Boolean));
    return ['all', ...Array.from(subs)];
  }, [recipes, activeCategory]);

  const filteredRecipes = recipes.filter(r => {
    const catMatch = activeCategory === 'all' || r.category === activeCategory;
    const subMatch = activeSub === 'all' || r.subcategory === activeSub;
    const searchMatch = r.name.toLowerCase().includes(searchQuery.toLowerCase());
    return catMatch && subMatch && searchMatch;
  });

  const handleSave = (data: any) => {
    if (view.type === 'edit' && view.id) {
      setRecipes(recipes.map(r => r.id === view.id ? { ...data, id: view.id } : r));
    } else {
      setRecipes([{ ...data, id: Date.now().toString() }, ...recipes]);
    }
    setView({ type: 'list' });
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(recipes, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `recipes_backup_${new Date().toLocaleDateString()}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        if (Array.isArray(imported)) {
          if (confirm(`Импортировать ${imported.length} рецептов? Текущие данные будут дополнены.`)) {
            setRecipes([...recipes, ...imported]);
            alert('Успешно импортировано!');
          }
        }
      } catch (err) {
        alert('Ошибка в файле!');
      }
    };
    reader.readAsText(file);
  };

  const activeRecipe = recipes.find(r => r.id === view.id);

  return (
    <div className="min-h-screen bg-[#1a1918] text-stone-300 p-4 md:p-12 font-sans selection:bg-[#d4af37] selection:text-[#1a1918]">
      <div className="max-w-7xl mx-auto pt-4 md:pt-0">
        
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-12">
          <div className="space-y-1">
            <h1 className="text-5xl md:text-7xl font-serif italic text-[#d4af37] leading-none">Cooking</h1>
            <p className="text-[11px] uppercase tracking-[0.6em] text-stone-500 font-black ml-1">by Larisa</p>
          </div>

          <div className="flex flex-col md:flex-row w-full md:w-auto gap-4 items-center">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-600" size={18} />
              <input 
                className="pl-12 pr-4 py-4 bg-white/[0.03] border border-white/10 rounded-2xl w-full focus:border-[#d4af37] outline-none text-white transition-all placeholder:text-stone-700"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button onClick={() => setView({ type: 'form' })} className="flex-1 md:flex-none bg-[#d4af37] text-[#1a1918] px-6 py-4 rounded-2xl font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-2 hover:brightness-110 transition-all">
                <Plus size={18} strokeWidth={3} /> Добавить
              </button>
              <button onClick={() => setView({ type: 'settings' })} className="p-4 bg-white/[0.05] text-stone-400 hover:text-white rounded-2xl transition-all">
                <Settings size={20} />
              </button>
            </div>
          </div>
        </header>

        <div className="mb-16 py-8 border-y border-white/[0.05] flex flex-col items-center text-center space-y-4">
          <Quote className="text-[#d4af37]/20" size={32} />
          <p className="text-xl md:text-2xl font-serif italic text-stone-400 max-w-2xl leading-relaxed">
            «Кулинария — это не просто рецепты, это искусство превращать простые ингредиенты в незабываемые эмоции».
          </p>
          <div className="w-12 h-px bg-[#d4af37]/30"></div>
        </div>

        <div className="flex flex-col lg:flex-row gap-16">
          <aside className="lg:w-72 space-y-10">
            <div className="space-y-4">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-stone-600 font-black px-6">Категории</h3>
              <nav className="space-y-2">
                <button onClick={() => {setActiveCategory('all'); setActiveSub('all');}} className={`w-full flex justify-between items-center px-6 py-4 rounded-2xl font-bold uppercase text-[11px] tracking-widest transition-all ${activeCategory === 'all' ? 'bg-[#d4af37] text-[#1a1918]' : 'bg-white/[0.02] text-stone-500 hover:bg-white/[0.05]'}`}>
                  <span>Все рецепты</span>
                  <span className="text-[10px] font-black">{categoryCounts.all}</span>
                </button>
                {CATEGORIES.map(cat => (
                  <button key={cat.value} onClick={() => {setActiveCategory(cat.value); setActiveSub('all');}} className={`w-full flex justify-between items-center px-6 py-4 rounded-2xl font-bold uppercase text-[11px] tracking-widest transition-all ${activeCategory === cat.value ? 'bg-[#d4af37] text-[#1a1918]' : 'bg-white/[0.02] text-stone-500 hover:bg-white/[0.05]'}`}>
                    <span>{cat.label}</span>
                    <span className="text-[10px] font-black">{categoryCounts[cat.value]}</span>
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          <main className="flex-1 space-y-10">
            {availableSubs.length > 1 && (
              <div className="flex flex-wrap gap-3 pb-8 border-b border-white/[0.05]">
                {availableSubs.map(s => (
                  <button key={s} onClick={() => setActiveSub(s)} className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border ${activeSub === s ? 'bg-[#d4af37] border-[#d4af37] text-[#1a1918]' : 'bg-transparent border-white/10 text-stone-500 hover:border-white/30'}`}>
                    {s === 'all' ? 'Все подкатегории' : s}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filteredRecipes.map(recipe => (
                <div key={recipe.id} onClick={() => setView({ type: 'detail', id: recipe.id })} className="bg-[#242321] border border-white/[0.03] rounded-[2.5rem] p-8 md:p-10 cursor-pointer hover:border-[#d4af37]/30 transition-all group relative overflow-hidden">
                  <div className="mb-8">
                    <div className="flex items-center gap-2 text-[#d4af37]/40 mb-2">
                      <Folder size={14} />
                      <span className="text-[10px] uppercase tracking-widest font-black">{recipe.subcategory || 'Общее'}</span>
                    </div>
                    <h3 className="text-3xl md:text-4xl font-serif italic text-white group-hover:text-[#d4af37] transition-colors leading-tight">{recipe.name}</h3>
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-4xl md:text-5xl font-light text-[#d4af37] tracking-tighter">{formatCurrency(calculateCost(recipe.ingredients))}</p>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-stone-600 font-black">{recipe.totalWeight}г {recipe.totalPieces > 0 ? `• ${recipe.totalPieces} шт` : ''}</p>
                    </div>
                    <div className="text-[#d4af37]/20 group-hover:text-[#d4af37] transition-colors"><ChevronRight size={32} strokeWidth={1} /></div>
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>

        <AnimatePresence mode="wait">
          {/* Настройки */}
          {view.type === 'settings' && (
            <motion.div key="modal-settings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/95 backdrop-blur-2xl z-50 flex items-center justify-center p-4">
              <motion.div initial={{ y: 50 }} animate={{ y: 0 }} className="bg-[#242321] w-full max-w-md rounded-[3rem] p-12 border border-white/10 shadow-2xl">
                <div className="flex justify-between items-center mb-10">
                  <h2 className="text-3xl font-serif italic text-[#d4af37]">Настройки</h2>
                  <button onClick={() => setView({ type: 'list' })} className="p-2 text-stone-500 hover:text-white"><X /></button>
                </div>
                <div className="space-y-6">
                  <button onClick={handleExport} className="w-full flex items-center justify-between p-6 bg-white/[0.03] rounded-2xl hover:bg-white/[0.08] transition-all group">
                    <div className="text-left">
                      <p className="text-white font-bold">Экспорт данных</p>
                      <p className="text-[10px] text-stone-500 uppercase tracking-widest mt-1">Скачать все рецепты файлом</p>
                    </div>
                    <Download className="text-[#d4af37]" />
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-between p-6 bg-white/[0.03] rounded-2xl hover:bg-white/[0.08] transition-all group">
                    <div className="text-left">
                      <p className="text-white font-bold">Импорт данных</p>
                      <p className="text-[10px] text-stone-500 uppercase tracking-widest mt-1">Загрузить рецепты из файла</p>
                    </div>
                    <Upload className="text-[#d4af37]" />
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handleImport} accept=".json" className="hidden" />
                </div>
              </motion.div>
            </motion.div>
          )}

          {(view.type === 'form' || view.type === 'edit') && (
            <motion.div key="modal-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/95 backdrop-blur-2xl z-50 flex items-center justify-center p-2 md:p-4">
              <motion.div initial={{ y: 50 }} animate={{ y: 0 }} className="bg-[#242321] w-full max-w-4xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto rounded-[2.5rem] md:rounded-[3rem] p-6 md:p-12 border border-white/10 shadow-2xl no-scrollbar">
                <div className="flex justify-between items-center mb-8 md:mb-12">
                  <h2 className="text-3xl md:text-4xl font-serif italic text-[#d4af37]">{view.type === 'edit' ? 'Редактирование' : 'Новый рецепт'}</h2>
                  <button onClick={() => setView({ type: 'list' })} className="p-3 text-stone-500 hover:text-white"><X size={24} /></button>
                </div>
                <RecipeForm initialData={activeRecipe} onSave={handleSave} />
              </motion.div>
            </motion.div>
          )}

          {view.type === 'detail' && activeRecipe && (
            <motion.div key="modal-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/98 backdrop-blur-3xl z-50 flex items-center justify-center p-2 md:p-4">
              <motion.div className="bg-[#242321] w-full max-w-4xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto rounded-[2.5rem] md:rounded-[3rem] p-6 md:p-12 border border-white/10 shadow-2xl no-scrollbar">
                <div className="flex justify-between items-center mb-8 md:mb-12">
                  <button onClick={() => setView({ type: 'list' })} className="flex items-center gap-3 text-stone-500 uppercase text-[11px] font-black tracking-[0.2em] hover:text-white transition-all"><ChevronLeft size={20} /> Назад</button>
                  <div className="flex gap-4">
                    <button onClick={() => setView({ type: 'edit', id: activeRecipe.id })} className="p-3 md:p-4 bg-white/5 text-stone-400 hover:text-[#d4af37] rounded-2xl transition-all"><Edit2 size={20} /></button>
                    <button onClick={() => { if(confirm('Удалить?')) { setRecipes(recipes.filter(r => r.id !== activeRecipe.id)); setView({ type: 'list' }); } }} className="p-3 md:p-4 bg-white/5 text-stone-800 hover:text-red-500 rounded-2xl transition-all"><Trash2 size={20} /></button>
                  </div>
                </div>
                <RecipeDetail recipe={activeRecipe} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function RecipeForm({ initialData, onSave }: any) {
  const [name, setName] = useState(initialData?.name || '');
  const [sub, setSub] = useState(initialData?.subcategory || '');
  const [cat, setCat] = useState(initialData?.category || 'cake');
  const [weight, setWeight] = useState(initialData?.totalWeight || '');
  const [pieces, setPieces] = useState(initialData?.totalPieces || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [ings, setIngs] = useState<Ingredient[]>(initialData?.ingredients || [{ id: '1', name: '', amount: 0, unit: 'г', price: 0 }]);

  return (
    <div className="space-y-8 md:space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Название</label>
          <input className="bg-black/30 border border-white/5 p-4 md:p-5 rounded-2xl w-full text-white outline-none focus:border-[#d4af37]" placeholder="Название" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Подкатегория</label>
          <input className="bg-black/30 border border-white/5 p-4 md:p-5 rounded-2xl w-full text-white outline-none focus:border-[#d4af37]" placeholder="Подкатегория" value={sub} onChange={e => setSub(e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Категория</label>
          <select className="bg-black/30 border border-white/5 p-4 md:p-5 rounded-2xl w-full text-white outline-none" value={cat} onChange={e => setCat(e.target.value)}>
            {CATEGORIES.map(c => <option key={c.value} value={c.value} className="bg-[#242321]">{c.label}</option>)}
          </select>
        </div>
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Вес выхода (г)</label>
          <input className="bg-black/30 border border-white/5 p-4 md:p-5 rounded-2xl w-full text-white outline-none focus:border-[#d4af37]" type="number" placeholder="Вес (г)" value={weight} onChange={e => setWeight(Number(e.target.value))} />
        </div>
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Кол-во штук</label>
          <input className="bg-black/30 border border-white/5 p-4 md:p-5 rounded-2xl w-full text-white outline-none focus:border-[#d4af37]" type="number" placeholder="Штук" value={pieces} onChange={e => setPieces(Number(e.target.value))} />
        </div>
      </div>

      {/* Улучшенное поле для заметок */}
      <div className="space-y-3">
        <label className="text-[10px] uppercase tracking-widest text-stone-600 font-black ml-4">Описание / Заметки</label>
        <textarea 
          className="bg-black/30 border border-white/5 p-5 rounded-2xl w-full text-white outline-none focus:border-[#d4af37] min-h-[160px] overflow-y-auto resize-none leading-relaxed whitespace-pre-wrap break-words" 
          placeholder="Особенности приготовления, время выпечки, секреты..." 
          value={notes} 
          onChange={e => setNotes(e.target.value)} 
        />
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center px-4">
          <h3 className="text-[10px] uppercase tracking-widest text-stone-600 font-black">Ингредиенты</h3>
          <button onClick={() => setIngs([...ings, { id: Date.now().toString(), name: '', amount: 0, unit: 'г', price: 0 }])} className="text-[#d4af37] text-[10px] font-black uppercase tracking-widest hover:underline">+ Добавить</button>
        </div>
        <div className="space-y-3">
          {ings.map((ing, idx) => (
            <div key={ing.id} className="grid grid-cols-12 gap-2 md:gap-3 bg-black/20 p-3 md:p-4 rounded-2xl border border-white/5 items-center">
              <input className="col-span-4 bg-transparent border-none outline-none text-white text-sm" placeholder="Ингредиент" value={ing.name} onChange={e => { const n = [...ings]; n[idx].name = e.target.value; setIngs(n); }} />
              <input className="col-span-2 bg-transparent border-none outline-none text-white text-sm text-center" type="number" placeholder="Кол" value={ing.amount || ''} onChange={e => { const n = [...ings]; n[idx].amount = Number(e.target.value); setIngs(n); }} />
              <select className="col-span-2 bg-transparent border-none outline-none text-[10px] text-stone-500 font-black uppercase" value={ing.unit} onChange={e => { const n = [...ings]; n[idx].unit = e.target.value as any; setIngs(n); }}>
                <option value="г">г</option><option value="л">л</option><option value="шт">шт</option>
              </select>
              <div className="col-span-3 flex flex-col">
                <label className="text-[8px] text-stone-600 uppercase font-black mb-1 text-right">
                  {ing.unit === 'г' ? 'Цена за кг' : ing.unit === 'л' ? 'Цена за л' : 'Цена за 10 шт'}
                </label>
                <input className="bg-transparent border-none outline-none text-[#d4af37] text-sm font-bold text-right" type="number" placeholder="Цена" value={ing.price || ''} onChange={e => { const n = [...ings]; n[idx].price = Number(e.target.value); setIngs(n); }} />
              </div>
              <button onClick={() => setIngs(ings.filter(i => i.id !== ing.id))} className="col-span-1 text-stone-800 hover:text-red-500 flex justify-end"><X size={18} /></button>
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => onSave({ name, subcategory: sub, category: cat, totalWeight: Number(weight), totalPieces: Number(pieces), notes, ingredients: ings })} className="w-full bg-[#d4af37] text-[#1a1918] p-6 rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs hover:brightness-110 transition-all">Сохранить рецепт</button>
    </div>
  );
}

function RecipeDetail({ recipe }: { recipe: Recipe }) {
  const totalCost = calculateCost(recipe.ingredients);
  const costPerPiece = recipe.totalPieces > 0 ? totalCost / recipe.totalPieces : 0;

  return (
    <div className="space-y-10 md:space-y-12">
      <div className="space-y-2">
        <p className="text-[#d4af37] uppercase text-[11px] tracking-[0.4em] font-black mb-2">{recipe.subcategory || 'Общее'}</p>
        <h2 className="text-5xl md:text-7xl font-serif italic text-white leading-tight">{recipe.name}</h2>
      </div>

      {/* Улучшенное отображение заметок */}
      {recipe.notes && (
        <div className="bg-white/[0.02] border border-white/[0.05] p-6 rounded-[2rem] flex gap-4 items-start">
          <FileText className="text-[#d4af37] shrink-0" size={20} />
          <div className="max-h-[300px] overflow-y-auto pr-2 no-scrollbar w-full">
            <p className="text-stone-400 text-sm leading-relaxed whitespace-pre-wrap italic break-words">
              {recipe.notes}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 py-8 md:py-12 border-y border-white/[0.05]">
        <div className="space-y-2">
          <p className="text-[11px] text-stone-600 uppercase tracking-[0.3em] font-black">Итого</p>
          <p className="text-4xl md:text-5xl text-[#d4af37] font-light tracking-tighter">{formatCurrency(totalCost)}</p>
        </div>
        <div className="space-y-2">
          <p className="text-[11px] text-stone-600 uppercase tracking-[0.3em] font-black">За 100 грамм</p>
          <p className="text-4xl md:text-5xl text-white font-light tracking-tighter">{formatCurrency((totalCost / (recipe.totalWeight || 1)) * 100 || 0)}</p>
        </div>
        {recipe.totalPieces > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] text-stone-600 uppercase tracking-[0.3em] font-black">За 1 штуку</p>
            <p className="text-4xl md:text-5xl text-white font-light tracking-tighter">{formatCurrency(costPerPiece)}</p>
          </div>
        )}
      </div>
      <div className="space-y-4">
        <h3 className="text-[11px] text-stone-600 uppercase tracking-[0.3em] font-black px-4">Состав</h3>
        <div className="space-y-3 max-h-80 overflow-y-auto pr-4 no-scrollbar">
          {recipe.ingredients && recipe.ingredients.map((ing, i) => {
            let itemCost = 0;
            if (ing.unit === 'г') itemCost = (ing.amount / 1000) * (ing.price || 0);
            else if (ing.unit === 'шт') itemCost = (ing.amount / 10) * (ing.price || 0);
            else itemCost = ing.amount * (ing.price || 0);

            return (
              <div key={i} className="flex justify-between items-center p-5 md:p-6 bg-white/[0.02] rounded-[2rem] border border-white/[0.05]">
                <div className="space-y-1">
                  <p className="text-white text-lg md:text-xl font-serif italic">{ing.name}</p>
                  <p className="text-[10px] text-stone-600 uppercase tracking-widest font-black">
                    {ing.amount}{ing.unit} • {formatCurrency(ing.price)} за {ing.unit === 'г' ? 'кг' : ing.unit === 'л' ? 'л' : '10 шт'}
                  </p>
                </div>
                <span className="text-xl md:text-2xl text-[#d4af37] font-light tracking-tight">{formatCurrency(itemCost)}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="pt-8 flex justify-between items-center border-t border-white/5">
        <div className="flex gap-8">
          <div className="space-y-1">
            <p className="text-[10px] text-stone-600 uppercase tracking-widest font-black">Вес выхода</p>
            <p className="text-2xl font-serif italic text-white">{recipe.totalWeight} г</p>
          </div>
          {recipe.totalPieces > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] text-stone-600 uppercase tracking-widest font-black">Кол-во штук</p>
              <p className="text-2xl font-serif italic text-white">{recipe.totalPieces} шт</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}