/*
 * A static snapshot of the homepage News tabs, taken from sahkar.ai on
 * 2026-12-07 when the circulars archive that fed them was retired. It is a
 * placeholder until a new source replaces it; nothing here updates itself.
 */

export type NewsItem = {
    id: string;
    title: string;
    reference_number: string | null;
    published_at: string | null;
    source_url: string | null;
};

export type NewsChannel = {
    key: string;
    label: string;
    items: NewsItem[];
};

const rbi = (id: string) =>
    `https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=${id}&Mode=0`;

export const NEWS: NewsChannel[] = [
    { key: 'gst', label: 'GST', items: [] },
    {
        key: 'income_tax',
        label: 'Income Tax',
        items: [
            {
                id: 'cbdt-circular-06-2026',
                title: 'CBDT Circular 06/2026',
                reference_number: 'Circular No. 06/2026',
                published_at: null,
                source_url: null,
            },
        ],
    },
    {
        key: 'rbi',
        label: 'RBI',
        items: [
            {
                id: 'rbi-910',
                title: 'Master Direction on Note Sorting Machines',
                reference_number: null,
                published_at: '2026-10-02',
                source_url: rbi('473MDD1229693F0604B6D996B1DF75C81E466'),
            },
            {
                id: 'rbi-912',
                title: 'Online submission of Form A2: Removal of limits on amount of remittance',
                reference_number: null,
                published_at: '2026-10-01',
                source_url: rbi('NT2796737482352AE4E488C0ECB304A05CDE1'),
            },
            {
                id: 'rbi-911',
                title: 'Non-Resident Deposits - Comprehensive Single Return (NRD-CSR)(R012): Submission under CIMS Sankalan Portal',
                reference_number: null,
                published_at: '2026-10-01',
                source_url: rbi('NT2800AE75657FD144B8ABC111ECF504BCC06'),
            },
            {
                id: 'rbi-909',
                title: 'Master Circular - Credit Facilities to Scheduled Castes (SCs) & Scheduled Tribes (STs)',
                reference_number: null,
                published_at: '2026-10-01',
                source_url: rbi(
                    '272MC011020266691348260DF4CF99ACE017F146409F1',
                ),
            },
            {
                id: 'rbi-908',
                title: 'Cassette - Swaps in ATMs',
                reference_number: null,
                published_at: '2026-10-01',
                source_url: rbi(
                    'NOTI27301102026D31353CD354443869BCAD069E0BF15CC',
                ),
            },
        ],
    },
    { key: 'nabard', label: 'NABARD', items: [] },
    { key: 'state_rcs', label: 'State RCS', items: [] },
];
