import { usePage } from '@inertiajs/react';

const copy = {
    en: {
        dashboard: 'Dashboard',
        notifications: 'Notifications',
        billing: 'Plans & billing',
        settings: 'Settings',
        ops: 'Operations',
        search: 'Search',
        welcome: 'Welcome',
        upgrade: 'Upgrade plan',
        login: 'Log in',
        loginTitle: 'Log in to your account',
        loginDescription: 'Enter your email and password below to log in',
        email: 'Email address',
        password: 'Password',
        forgot: 'Forgot your password?',
        remember: 'Remember me',
        noAccount: "Don't have an account?",
        signup: 'Sign up',
    },
    hi: {
        dashboard: 'डैशबोर्ड',
        notifications: 'सूचनाएँ',
        billing: 'प्लान और बिलिंग',
        settings: 'सेटिंग्स',
        ops: 'संचालन',
        search: 'खोजें',
        welcome: 'स्वागत है',
        upgrade: 'प्लान अपग्रेड करें',
        login: 'लॉग इन करें',
        loginTitle: 'अपने खाते में लॉग इन करें',
        loginDescription: 'लॉग इन करने के लिए अपना ईमेल और पासवर्ड दर्ज करें',
        email: 'ईमेल पता',
        password: 'पासवर्ड',
        forgot: 'पासवर्ड भूल गए?',
        remember: 'मुझे याद रखें',
        noAccount: 'खाता नहीं है?',
        signup: 'साइन अप करें',
    },
    gu: {
        dashboard: 'ડેશબોર્ડ',
        notifications: 'સૂચનાઓ',
        billing: 'પ્લાન અને બિલિંગ',
        settings: 'સેટિંગ્સ',
        ops: 'ઓપરેશન્સ',
        search: 'શોધો',
        welcome: 'સ્વાગત છે',
        upgrade: 'પ્લાન અપગ્રેડ કરો',
        login: 'લૉગ ઇન કરો',
        loginTitle: 'તમારા ખાતામાં લૉગ ઇન કરો',
        loginDescription: 'લૉગ ઇન કરવા માટે ઇમેઇલ અને પાસવર્ડ દાખલ કરો',
        email: 'ઇમેઇલ સરનામું',
        password: 'પાસવર્ડ',
        forgot: 'પાસવર્ડ ભૂલી ગયા?',
        remember: 'મને યાદ રાખો',
        noAccount: 'ખાતું નથી?',
        signup: 'સાઇન અપ કરો',
    },
    mr: {
        dashboard: 'डॅशबोर्ड',
        notifications: 'सूचना',
        billing: 'प्लॅन आणि बिलिंग',
        settings: 'सेटिंग्ज',
        ops: 'ऑपरेशन्स',
        search: 'शोधा',
        welcome: 'स्वागत आहे',
        upgrade: 'प्लॅन अपग्रेड करा',
        login: 'लॉग इन करा',
        loginTitle: 'तुमच्या खात्यात लॉग इन करा',
        loginDescription: 'लॉग इन करण्यासाठी ईमेल आणि पासवर्ड टाका',
        email: 'ईमेल पत्ता',
        password: 'पासवर्ड',
        forgot: 'पासवर्ड विसरलात?',
        remember: 'मला लक्षात ठेवा',
        noAccount: 'खाते नाही?',
        signup: 'साइन अप करा',
    },
} as const;

export function useT() {
    const page = usePage().props;
    const locale = ((page.product as { locale?: keyof typeof copy } | null)
        ?.locale ??
        page.locale ??
        'en') as keyof typeof copy;

    return (key: keyof typeof copy.en) => copy[locale]?.[key] ?? copy.en[key];
}
