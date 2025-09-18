import { DisplayPayment } from './types';

export const formatNumber = (num: number): string => {
    try {
        return new Intl.NumberFormat('fa-IR').format(num);
    } catch (e) {
        return String(num);
    }
};

export const formatShamsi = (date: Date | string): string => {
    try {
        const d = typeof date === 'string' ? new Date(date) : date;
        return new Intl.DateTimeFormat('fa-IR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(d);
    } catch (e) {
        return 'تاریخ نامعتبر';
    }
};

export const getPaymentStatus = (dueDate: Date, paymentDate?: string): { status: DisplayPayment['status'], statusLabel: string, statusColorClass: string } => {
    if (paymentDate) {
        return { status: 'paid', statusLabel: `پرداخت شده در ${formatShamsi(new Date(paymentDate))}`, statusColorClass: 'text-green-400' };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { status: 'overdue', statusLabel: `دیرکرد: ${Math.abs(diffDays)} روز`, statusColorClass: 'text-red-500 font-bold' };
    }
    if (diffDays === 0) {
        return { status: 'due_today', statusLabel: 'سررسید امروز', statusColorClass: 'text-orange-400 font-bold' };
    }
    if (diffDays <= 7) {
        return { status: 'due_soon', statusLabel: `${diffDays} روز مانده`, statusColorClass: 'text-yellow-400' };
    }
    return { status: 'upcoming', statusLabel: `سررسید: ${formatShamsi(due)}`, statusColorClass: 'text-gray-400' };
};

export const JALALI_MONTHS = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
];

export const isJalaliLeap = (jalaliYear: number): boolean => {
    // Algorithmic approach for Jalali leap year detection
    const r = (jalaliYear - 474) % 2820;
    return (((r + 474 + 38) * 682) % 2816) < 682;
};

export const toJalali = (gregorianDate: Date): { jy: number, jm: number, jd: number } => {
    let gy = gregorianDate.getFullYear();
    let gm = gregorianDate.getMonth() + 1;
    let gd = gregorianDate.getDate();

    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let jy = (gy <= 1600) ? 0 : 979;
    gy -= (gy <= 1600) ? 621 : 1600;
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + (Math.floor((gy2 + 3) / 4)) - (Math.floor((gy2 + 99) / 100)) + (Math.floor((gy2 + 399) / 400)) - 80 + gd + g_d_m[gm - 1];
    jy += 621;
    if(days > 0) {
        jy += 33 * (Math.floor(days / 12053));
        days %= 12053;
        jy += 4 * (Math.floor(days / 1461));
        days %= 1461;
        if (days > 365) {
            jy += Math.floor((days - 1) / 365);
            days = (days - 1) % 365;
        }
    } else {
        jy -= 1;
    }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return { jy, jm, jd };
};


export const toGregorian = (jy: number, jm: number, jd: number): Date => {
    let gy = (jy <= 979) ? 621 : 1600;
    jy -= (jy <= 979) ? 0 : 979;
    let days = (365 * jy) + (Math.floor(jy / 33) * 8) + (Math.floor(((jy % 33) + 3) / 4)) + 78 + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    gy += 400 * (Math.floor(days / 146097));
    days %= 146097;
    if (days > 36524) {
        days--;
        gy += 100 * (Math.floor(days / 36524));
        days %= 36524;
        if (days >= 365) days++;
    }
    gy += 4 * (Math.floor(days / 1461));
    days %= 1461;
    if (days > 365){
        gy += Math.floor((days-1)/365);
        days = (days-1)%365;
    }
    let gd = days + 1;
    const sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm;
    for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
    return new Date(gy, gm - 1, gd);
};