
import React, { useState, useEffect, useMemo } from 'react';
import { Installment, Debt, FixedCost, ItemType, BaseItem, AnyItem, Income, Saving, Investment, Reminder } from './types';
import { getPaymentStatus, formatShamsi } from './utils';
import Summary from './components/Summary';
import ListSection from './components/ListSection';
import FinancialItem from './components/FinancialItem';
import AddItemModal from './components/AddItemModal';
import InstallmentCard from './components/InstallmentCard';
import FixedCostCard from './components/FixedCostCard';
import DetailPage from './components/DetailPage';
import ArchivePage from './components/ArchivePage';
import ReminderSection from './components/ReminderSection';
import { PlusIcon, ArchiveIcon } from './components/icons';

type ViewState = 
    | { page: 'main' }
    | { page: 'details'; item: AnyItem, type: ItemType.Installment | ItemType.FixedCost }
    | { page: 'archive' };

export const App: React.FC = () => {
    const [view, setView] = useState<ViewState>({ page: 'main' });

    const [incomes, setIncomes] = useState<Income[]>([]);
    const [installments, setInstallments] = useState<Installment[]>([]);
    const [debts, setDebts] = useState<Debt[]>([]);
    const [fixedCosts, setFixedCosts] = useState<FixedCost[]>([]);
    const [savings, setSavings] = useState<Saving[]>([]);
    const [investments, setInvestments] = useState<Investment[]>([]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<{ item: AnyItem; type: ItemType } | null>(null);

    // --- Data Persistence Hooks ---
    useEffect(() => {
        const loadData = <T,>(key: string, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
            try {
                const saved = localStorage.getItem(key);
                if (saved) {
                    const parsedData = JSON.parse(saved);
                    // Ensure it's an array and filter out any null/undefined items
                    if (Array.isArray(parsedData)) {
                        setter(parsedData.filter(item => item != null));
                    } else {
                        setter([]);
                    }
                } else {
                    setter([]);
                }
            } catch (error) { 
                console.error(`Failed to load data for ${key}:`, error); 
                setter([]); 
            }
        };
        loadData<Income>('incomes', setIncomes);
        loadData<Installment>('installments', setInstallments);
        loadData<Debt>('debts', setDebts);
        loadData<FixedCost>('fixedCosts', setFixedCosts);
        loadData<Saving>('savings', setSavings);
        loadData<Investment>('investments', setInvestments);
    }, []);

    const useSaveToLocalStorage = <T,>(key: string, data: T) => {
        useEffect(() => {
            try { localStorage.setItem(key, JSON.stringify(data)); } 
            catch (error) { console.error(`Failed to save data for ${key}:`, error); }
        }, [key, data]);
    };
    useSaveToLocalStorage('incomes', incomes);
    useSaveToLocalStorage('installments', installments);
    useSaveToLocalStorage('debts', debts);
    useSaveToLocalStorage('fixedCosts', fixedCosts);
    useSaveToLocalStorage('savings', savings);
    useSaveToLocalStorage('investments', investments);
    
    // --- State Update Handlers ---
    const handleSaveItem = (item: AnyItem, type: ItemType) => {
        const updateState = <T extends BaseItem>(setter: React.Dispatch<React.SetStateAction<T[]>>, newItem: T) => {
            setter(prevState => {
                const index = prevState.findIndex(i => i.id === newItem.id);
                if (index > -1) {
                    const newState = [...prevState];
                    newState[index] = newItem;
                    return newState;
                }
                return [...prevState, newItem];
            });
        };
        switch(type) {
            case ItemType.Income: updateState(setIncomes, item as Income); break;
            case ItemType.Installment: updateState(setInstallments, item as Installment); break;
            case ItemType.Debt: updateState(setDebts, item as Debt); break;
            case ItemType.FixedCost: updateState(setFixedCosts, item as FixedCost); break;
            case ItemType.Saving: updateState(setSavings, item as Saving); break;
            case ItemType.Investment: updateState(setInvestments, item as Investment); break;
        }
    };

    const handleDeleteItem = (id: string, type: ItemType) => {
        if (!window.confirm("آیا از حذف این مورد اطمینان دارید؟ این عمل قابل بازگشت نیست.")) return;
        const deleteFromState = <T extends BaseItem>(setter: React.Dispatch<React.SetStateAction<T[]>>) => {
            setter(prev => prev.filter(item => item.id !== id));
        };
        switch(type) {
            case ItemType.Income: deleteFromState(setIncomes); break;
            case ItemType.Installment: deleteFromState(setInstallments); break;
            case ItemType.Debt: deleteFromState(setDebts); break;
            case ItemType.FixedCost: deleteFromState(setFixedCosts); break;
            case ItemType.Saving: deleteFromState(setSavings); break;
            case ItemType.Investment: deleteFromState(setInvestments); break;
        }
        if (view.page === 'details' && view.item.id === id) {
            setView({ page: 'main' });
        }
    };

    const handlePayNextInstallment = (installmentId: string) => {
        const today = new Date().toISOString().split('T')[0];
        setInstallments(prev => prev.map(inst => {
            if (inst.id === installmentId) {
                const paidCount = inst.payments.length;
                if (paidCount < inst.totalInstallments) {
                    const nextInstallmentNumber = paidCount + 1;
                    if (!inst.payments.some(p => p.installmentNumber === nextInstallmentNumber)) {
                        const newPayments = [...inst.payments, { installmentNumber: nextInstallmentNumber, paymentDate: today }];
                        const updatedInstallment = { ...inst, payments: newPayments };
                        if (view.page === 'details') setView({ ...view, item: updatedInstallment });
                        return updatedInstallment;
                    }
                }
            }
            return inst;
        }));
    };

    const handlePayCurrentMonthFixedCost = (costId: string) => {
        const today = new Date();
        const forPeriod = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        const paymentDate = today.toISOString().split('T')[0];

        setFixedCosts(prev => prev.map(cost => {
            if (cost.id === costId && !cost.payments.some(p => p.forPeriod === forPeriod)) {
                 const newPayments = [...cost.payments, { forPeriod, paymentDate }];
                 const updatedCost = { ...cost, payments: newPayments };
                 if (view.page === 'details') setView({ ...view, item: updatedCost });
                 return updatedCost;
            }
            return cost;
        }));
    };
    
    const handlePayFromDetailPage = (paymentId: string) => {
        const [type, parentId, detail] = paymentId.split('::');
        const today = new Date().toISOString().split('T')[0];

        if (type === 'inst') {
            const installmentNumber = parseInt(detail);
            setInstallments(prev => prev.map(inst => {
                if (inst.id === parentId && !inst.payments.some(p => p.installmentNumber === installmentNumber)) {
                    const newPayments = [...inst.payments, { installmentNumber, paymentDate: today }];
                    const updatedInstallment = { ...inst, payments: newPayments };
                    if (view.page === 'details') setView({ ...view, item: updatedInstallment });
                    return updatedInstallment;
                }
                return inst;
            }));
        } else if (type === 'fc') {
            const forPeriod = detail;
             setFixedCosts(prev => prev.map(cost => {
                if (cost.id === parentId && !cost.payments.some(p => p.forPeriod === forPeriod)) {
                     const newPayments = [...cost.payments, { forPeriod, paymentDate: today }];
                     const updatedCost = { ...cost, payments: newPayments };
                     if (view.page === 'details') setView({ ...view, item: updatedCost });
                     return updatedCost;
                }
                return cost;
            }));
        }
    };

    const handleUnpayItem = (paymentId: string) => {
        const [type, parentId, detail] = paymentId.split('::');
        
        if (type === 'inst') {
            const installmentNumber = parseInt(detail);
            setInstallments(prev => prev.map(inst => {
                if (inst.id === parentId) {
                    const newPayments = inst.payments.filter(p => p.installmentNumber !== installmentNumber);
                    const updatedInstallment = { ...inst, payments: newPayments };
                    if (view.page === 'details') setView({ ...view, item: updatedInstallment });
                    return updatedInstallment;
                }
                return inst;
            }));
        } else if (type === 'fc') {
            const forPeriod = detail;
             setFixedCosts(prev => prev.map(cost => {
                if (cost.id === parentId) {
                     const newPayments = cost.payments.filter(p => p.forPeriod !== forPeriod);
                     const updatedCost = { ...cost, payments: newPayments };
                     if (view.page === 'details') setView({ ...view, item: updatedCost });
                     return updatedCost;
                }
                return cost;
            }));
        }
    };

    const handleArchiveInstallment = (id: string) => {
        setInstallments(prev => prev.map(inst => 
            inst.id === id ? { ...inst, archived: true } : inst
        ));
    };

    const handleUnarchiveInstallment = (id: string) => {
        setInstallments(prev => prev.map(inst => 
            inst.id === id ? { ...inst, archived: false } : inst
        ));
    };
    
    // --- UI Navigation and Modal Handlers ---
    const handleViewDetails = (id: string, type: ItemType.Installment | ItemType.FixedCost) => {
        let itemToView;
        if (type === ItemType.Installment) {
            itemToView = installments.find(i => i.id === id);
        } else {
            itemToView = fixedCosts.find(fc => fc.id === id);
        }
        if (itemToView) {
            setView({ page: 'details', item: itemToView, type });
        }
    };
    
    const handleViewArchive = () => setView({ page: 'archive' });

    const handleReturnToList = () => setView({ page: 'main' });

    const handleOpenEditModal = (item: BaseItem, type: ItemType) => {
        setEditingItem({ item: item as AnyItem, type });
        setIsModalOpen(true);
    };

    const handleOpenAddModal = () => {
        setEditingItem(null);
        setIsModalOpen(true);
    };
    
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingItem(null);
    };
    
    const sortedDebts = useMemo(() => [...debts].sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()), [debts]);
    const activeInstallments = useMemo(() => installments.filter(i => !i.archived), [installments]);
    const archivedInstallments = useMemo(() => installments.filter(i => i.archived), [installments]);
    const activeInstallmentsCount = useMemo(() => activeInstallments.filter(i => i.payments.length < i.totalInstallments).length, [activeInstallments]);

    const upcomingReminders = useMemo((): Reminder[] => {
        const reminders: Reminder[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Active installments
        installments
            .filter(inst => !inst.archived && inst.reminderDays && inst.reminderDays > 0 && inst.payments.length < inst.totalInstallments)
            .forEach(inst => {
                const nextInstallmentNumber = inst.payments.length + 1;
                const startDate = new Date(inst.startDate);
                const dueDate = new Date(startDate.getFullYear(), startDate.getMonth() + (nextInstallmentNumber - 1), inst.paymentDayOfMonth);
                dueDate.setHours(0, 0, 0, 0);

                const reminderDate = new Date(dueDate);
                reminderDate.setDate(dueDate.getDate() - inst.reminderDays!);
                
                if (today >= reminderDate) {
                    const diffTime = dueDate.getTime() - today.getTime();
                    const daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    reminders.push({
                        itemId: inst.id,
                        itemType: ItemType.Installment,
                        title: inst.title,
                        amount: inst.amount,
                        dueDate: dueDate,
                        daysUntilDue: daysUntilDue
                    });
                }
            });

        // Debts
        debts
            .filter(debt => debt.reminderDays && debt.reminderDays > 0)
            .forEach(debt => {
                const dueDate = new Date(debt.dueDate);
                dueDate.setHours(0, 0, 0, 0);
                const reminderDate = new Date(dueDate);
                reminderDate.setDate(dueDate.getDate() - debt.reminderDays!);

                if (today >= reminderDate) {
                    const diffTime = dueDate.getTime() - today.getTime();
                    const daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    reminders.push({
                        itemId: debt.id,
                        itemType: ItemType.Debt,
                        title: debt.title,
                        amount: debt.amount,
                        dueDate: dueDate,
                        daysUntilDue: daysUntilDue
                    });
                }
            });
        
        return reminders.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
    }, [installments, debts]);


    const renderMainPage = () => (
        <>
            <ReminderSection reminders={upcomingReminders} />
            <Summary 
                incomes={incomes}
                installments={installments} 
                debts={debts} 
                fixedCosts={fixedCosts}
                savings={savings}
                investments={investments}
            />
            
            <ListSection title="درآمدها" count={incomes.length}>
                {incomes.length > 0 ? incomes.map(item => (
                    <FinancialItem key={item.id} item={item} type={ItemType.Income}
                        onDelete={(id) => handleDeleteItem(id, ItemType.Income)}
                        onEdit={() => handleOpenEditModal(item, ItemType.Income)} />
                )) : <p className="text-gray-400 text-center py-4">هنوز درآمدی اضافه نکرده‌اید.</p>}
            </ListSection>

            <ListSection title="اقساط" count={activeInstallmentsCount}>
                {activeInstallments.length > 0 ? activeInstallments.map(item => (
                    <InstallmentCard key={item.id} item={item} 
                        onPay={handlePayNextInstallment} 
                        onDelete={handleDeleteItem}
                        onEdit={() => handleOpenEditModal(item, ItemType.Installment)}
                        onViewDetails={handleViewDetails}
                        onArchive={handleArchiveInstallment}
                        />
                )) : <p className="text-gray-400 text-center py-4">هنوز قسطی اضافه نکرده‌اید.</p>}
            </ListSection>

            <ListSection title="هزینه‌های ثابت ماهانه" count={fixedCosts.length}>
                {fixedCosts.length > 0 ? fixedCosts.map(item => (
                    <FixedCostCard key={item.id} item={item}
                        onPay={handlePayCurrentMonthFixedCost}
                        onDelete={handleDeleteItem}
                        onEdit={() => handleOpenEditModal(item, ItemType.FixedCost)}
                        onViewDetails={handleViewDetails}
                    />
                )) : <p className="text-gray-400 text-center py-4">هنوز هزینه ثابتی اضافه نکرده‌اید.</p>}
            </ListSection>

            <ListSection title="بدهی‌ها" count={debts.length}>
                {sortedDebts.length > 0 ? sortedDebts.map(item => {
                    const status = getPaymentStatus(new Date(item.dueDate));
                    return (
                        <FinancialItem key={item.id} item={item} type={ItemType.Debt}
                            onDelete={(id) => handleDeleteItem(id, ItemType.Debt)} 
                            onEdit={() => handleOpenEditModal(item, ItemType.Debt)} 
                            status={{label: status.statusLabel, colorClass: status.statusColorClass}} />
                    )
                }) : <p className="text-gray-400 text-center py-4">هنوز بدهی‌ای اضافه نکرده‌اید.</p>}
            </ListSection>

            <ListSection title="پس‌اندازها" count={savings.length}>
                {savings.length > 0 ? savings.map(item => (
                    <FinancialItem key={item.id} item={item} type={ItemType.Saving}
                        onDelete={(id) => handleDeleteItem(id, ItemType.Saving)}
                        onEdit={() => handleOpenEditModal(item, ItemType.Saving)} />
                )) : <p className="text-gray-400 text-center py-4">هنوز پس‌اندازی اضافه نکرده‌اید.</p>}
            </ListSection>

            <ListSection title="سرمایه‌گذاری‌ها" count={investments.length}>
                {investments.length > 0 ? investments.map(item => (
                    <FinancialItem key={item.id} item={item} type={ItemType.Investment}
                        onDelete={(id) => handleDeleteItem(id, ItemType.Investment)}
                        onEdit={() => handleOpenEditModal(item, ItemType.Investment)} />
                )) : <p className="text-gray-400 text-center py-4">هنوز سرمایه‌گذاری‌ای اضافه نکرده‌اید.</p>}
            </ListSection>
        </>
    );

    return (
        <div className="bg-gray-900 min-h-screen text-gray-200 p-4 md:p-8">
            <div className="max-w-5xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-white">مدیر مالی من</h1>
                     <div className="flex items-center gap-4">
                        {view.page === 'main' && archivedInstallments.length > 0 && (
                            <button
                                onClick={handleViewArchive}
                                className="flex items-center space-x-2 space-x-reverse bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition-colors">
                                <ArchiveIcon className="w-5 h-5" />
                                <span className="font-semibold">آرشیو</span>
                            </button>
                        )}
                        {view.page === 'main' && (
                            <button 
                                onClick={handleOpenAddModal}
                                className="flex items-center space-x-2 space-x-reverse bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-lg">
                                <PlusIcon className="w-5 h-5" />
                                <span className="font-semibold">افزودن</span>
                            </button>
                        )}
                    </div>
                </header>

                <main className="space-y-8">
                    {view.page === 'main' && renderMainPage()}
                    {view.page === 'details' && (
                        <DetailPage 
                            item={view.item}
                            type={view.type}
                            onBack={handleReturnToList}
                            onPay={handlePayFromDetailPage}
                            onUnpay={handleUnpayItem}
                        />
                    )}
                    {view.page === 'archive' && (
                        <ArchivePage
                            archivedInstallments={archivedInstallments}
                            onBack={handleReturnToList}
                            onUnarchive={handleUnarchiveInstallment}
                            onDelete={handleDeleteItem}
                        />
                    )}
                </main>

                <footer className="text-center mt-12 text-gray-500">
                    <p>ساخته شده توسط محمد احمدی برای مدیریت بهتر امور مالی</p>
                </footer>
            </div>
            
            <AddItemModal 
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSave={handleSaveItem}
                itemToEdit={editingItem}
            />
        </div>
    );
};
