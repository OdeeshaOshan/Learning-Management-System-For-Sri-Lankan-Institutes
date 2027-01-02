import React from 'react';

interface Lecturer {
  subject: string;
  nameSi: string;
  nameEn: string;
  qualifications: string[];
  phone: string;
  telHref: string;
}

interface StudentResult {
  rank: number;
  name: string;
  grades: string;
  indexNo: string;
  university?: string;
}

const lecturers: Lecturer[] = [
  {
    subject: 'SFT',
    nameSi: 'සානුක කුමාරසිංහ',
    nameEn: 'Sanuka Kumarasinghe',
    qualifications: [
      'B.ET (Hons) in Material and Nano Science Technology',
      'Wayamba University of Sri Lanka',
    ],
    phone: '076 0435935',
    telHref: 'tel:0760435935',
  },
  {
    subject: 'ET',
    nameSi: 'දසුන් කරුණාරත්න',
    nameEn: 'Dasun Karunarathna',
    qualifications: [
      'B.ET (Hons) in Energy and Environment Technology (UG)',
      'University of Sri Jayewardenepura',
    ],
    phone: '078 3005075',
    telHref: 'tel:0783005075',
  },
  {
    subject: 'ICT',
    nameSi: 'නදීර සම්පත්',
    nameEn: 'Nadeera Sampath',
    qualifications: [
      'B.ET (Hons) in Materials and Nano Science Technology',
      'Wayamba University of Sri Lanka',
      'Dip in Software Engineering, BIT (UCSC), NDICT',
    ],
    phone: '075 5598631',
    telHref: 'tel:0755598631',
  },
];

const results2026: StudentResult[] = [
  {
    rank: 25,
    name: 'M. K. Anuja Kalhara',
    grades: 'SFT: A | ET: B | ICT: A',
    indexNo: '3358364',
  },
  {
    rank: 53,
    name: 'M. A. P. H. Manchanayaka',
    grades: 'SFT: B | ET: B | ICT: C',
    indexNo: '3763609',
  },
  {
    rank: 58,
    name: 'G. A. D. Kasthuri Galagama',
    grades: 'SFT: B | BST: B | ICT: B',
    indexNo: '3688003',
  },
  {
    rank: 94,
    name: 'Y. A. L. Vinulaka Yapa',
    grades: 'SFT: C | BST: C | ICT: C',
    indexNo: '3357376',
  },
  {
    rank: 102,
    name: 'T. G. Mithun Kaveesha',
    grades: 'SFT: C | ET: C | ICT: C',
    indexNo: '4722000',
  },
  {
    rank: 104,
    name: 'R. P. Hansana Denuwan',
    grades: 'SFT: B | BST: B | ICT: B',
    indexNo: '3687449',
  },
  {
    rank: 125,
    name: 'T. Senidu Wickramarachchi',
    grades: 'SFT: B | ET: B | ICT: B',
    indexNo: '3359204',
  },
  {
    rank: 198,
    name: 'N. G. L. N. Nanayakkara',
    grades: 'SFT: C | BST: C | ICT: C',
    indexNo: '3725960',
  },
  {
    rank: 207,
    name: 'Prabodhi Chamathka',
    grades: 'SFT: B | ET: C | ICT: C',
    indexNo: '—',
  },
  {
    rank: 396,
    name: 'Prabodhi Chamathka',
    grades: 'SFT: C | ET: C | ICT: C',
    indexNo: '3972763',
  },
];

const pastUniversityStudents: StudentResult[] = [
  {
    rank: 19,
    name: 'Nirasha Sewmini',
    grades: 'SFT: B | BST: B | ICT: B',
    indexNo: '—',
    university: 'ශ්‍රී ජයවර්ධනපුර විශ්වවිද්‍යාලය',
  },
  {
    rank: 55,
    name: 'Samadhi Weerasuriya',
    grades: 'SFT: B | BST: B | ICT: B',
    indexNo: '1374427',
    university: 'මොරටුව විශ්වවිද්‍යාලය',
  },
  {
    rank: 73,
    name: 'M. P. Nethmi Kaveesha Hasanjalee',
    grades: 'SFT: B | BST: C | ICT: C',
    indexNo: '8167966',
    university: 'ඌව වෙල්ලස්ස විශ්වවිද්‍යාලය',
  },
  {
    rank: 112,
    name: 'U. I. S. Sandaransi Karunarathne',
    grades: 'SFT: A | ET: C | ICT: B',
    indexNo: '7666691',
    university: 'වයඹ විශ්වවිද්‍යාලය',
  },
  {
    rank: 239,
    name: 'W. A. S. Sandeepa Wijayalath',
    grades: 'SFT: C | ET: B | ICT: C',
    indexNo: '6625010',
    university: 'සබරගමුව විශ්වවිද්‍යාලය',
  },
  {
    rank: 0,
    name: 'E. M. O. Pulinda Ekanayaka',
    grades: 'SFT: C | ET: B | ICT: C',
    indexNo: '1029274',
    university: 'යාපනය විශ්වවිද්‍යාලය',
  },
];

export const ResultsPage: React.FC<{ homeHref?: string }> = ({
  homeHref = '/',
}) => {
  return (
    <div className="min-h-screen bg-[#0f0704] text-white font-['Poppins','Noto_Sans_Sinhala',sans-serif]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-amber-500/20 bg-[#0f0704]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <a
            href={homeHref}
            className="text-lg font-bold text-amber-400 hover:text-amber-300 transition"
          >
            ← ප්‍රධාන පිටුවට
          </a>
          <span className="rounded-full border border-rose-500/40 bg-rose-950/50 px-3 py-1 text-xs font-semibold text-rose-200">
            2029 A/L නව පන්ති ආරම්භය
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-14">
        {/* Hero / Header */}
        <section className="text-center space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-amber-400 sm:text-4xl">
            තාක්ෂණවේදයට හොඳම ඇදුරුමඩුල්ල
          </h1>
          <p className="text-sm text-rose-100/80 sm:text-base">
            SFT • ET • ICT — 2026 A/L ප්‍රතිඵල සහ පසුගිය වසරවල සරසවි වරම් ලැබූ සිසුන්
          </p>
        </section>

        {/* Lecturer Panel */}
        <section className="grid gap-5 md:grid-cols-3">
          {lecturers.map((lec) => (
            <div
              key={lec.subject}
              className="rounded-2xl border border-rose-400/30 bg-gradient-to-br from-[#a5162a]/25 to-[#440a12]/45 p-5 backdrop-blur-md shadow-xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-lg bg-amber-400 px-3 py-1 text-sm font-extrabold text-black">
                  {lec.subject}
                </span>
                <a
                  href={lec.telHref}
                  className="text-sm font-bold text-emerald-300 hover:text-emerald-200 transition"
                >
                  📞 {lec.phone}
                </a>
              </div>
              <h3 className="text-xl font-bold text-white">{lec.nameSi}</h3>
              <p className="text-xs text-amber-300/90 mb-2">{lec.nameEn}</p>
              <ul className="space-y-1 text-xs text-rose-100/80">
                {lec.qualifications.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* 2026 A/L Results Section */}
        <section className="space-y-6">
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5 sm:flex-row">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                2026 A/L අපේ ප්‍රතිඵල
              </h2>
              <p className="text-sm text-emerald-200/80">
                Engineering Technology / Biosystem Technology Stream
              </p>
            </div>
            <div className="rounded-xl bg-amber-400 px-5 py-2 text-center text-black shadow-lg">
              <span className="block text-[11px] font-bold uppercase tracking-wide">
                සරසවි ප්‍රතිශතය
              </span>
              <span className="text-2xl font-extrabold">65%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {results2026.map((student) => (
              <div
                key={`${student.rank}-${student.indexNo}-${student.name}`}
                className="flex flex-col items-center rounded-2xl border border-rose-400/30 bg-gradient-to-br from-[#a5162a]/25 to-[#440a12]/45 p-4 text-center backdrop-blur-md shadow-lg transition hover:-translate-y-1 hover:border-rose-300/60"
              >
                <div className="mb-3 flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-amber-400/80 bg-gradient-to-b from-amber-500/30 to-rose-950/80 shadow-inner">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                    District
                  </span>
                  <span className="text-2xl font-extrabold text-white leading-none">
                    {student.rank}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white leading-snug">
                  {student.name}
                </h3>
                <p className="mt-1.5 text-xs font-semibold text-amber-300">
                  {student.grades}
                </p>
                <p className="mt-1 text-[11px] text-rose-100/70">
                  Index: {student.indexNo}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Past University Selected Students */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4 text-center">
            <h2 className="text-2xl font-extrabold text-white">
              පසුගිය වසරවල සරසවි වරම් ලැබූ සිසුන්
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pastUniversityStudents.map((student) => (
              <div
                key={student.name}
                className="flex items-center gap-4 rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#2a1207]/90 to-[#150804]/90 p-4 shadow-lg"
              >
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/15 text-center">
                  {student.rank > 0 ? (
                    <>
                      <span className="text-[9px] font-semibold uppercase text-amber-200">
                        District
                      </span>
                      <span className="text-lg font-extrabold text-amber-300 leading-none">
                        {student.rank}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-amber-300">UNI</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-emerald-300 truncate">
                    {student.university}
                  </p>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {student.name}
                  </h3>
                  <p className="text-xs font-medium text-amber-300 mt-0.5">
                    {student.grades}
                  </p>
                  <p className="text-[11px] text-rose-100/70">
                    Index: {student.indexNo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Institutes Footer Banner */}
        <section className="flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-center text-sm font-bold">
          <span className="rounded-lg bg-white/10 px-4 py-2 text-rose-200">
            SIPSARA — Gampaha
          </span>
          <span className="rounded-lg bg-white/10 px-4 py-2 text-amber-300">
            සිග්මා — Minuwangoda
          </span>
          <span className="rounded-lg bg-sky-500/20 px-4 py-2 text-sky-300">
            ලංකාවටම ONLINE (Zoom)
          </span>
        </section>
      </main>
    </div>
  );
};

export default ResultsPage;