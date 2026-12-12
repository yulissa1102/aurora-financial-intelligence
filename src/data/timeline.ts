// Offsets are relative to the cited central date. No synthetic news is inserted.
export type News = [number, string, string]
const fed = 'https://www.federalreserve.gov/newsevents/pressreleases/'
const boe = 'https://www.bankofengland.co.uk/'
const related: News[][] = [
  [
    [
      -8,
      'Fannie Mae and Freddie Mac enter conservatorship.',
      'https://www.federalreserve.gov/boarddocs/rptcongress/annual08/pdf/ar08.pdf#page=227',
    ],
    [1, 'The Fed authorises a loan facility for AIG.', fed + 'other20080916a.htm'],
  ],
  [
    [
      1,
      'The Bank of England responds to the vote.',
      boe + 'news/2016/june/statement-from-the-governor-of-the-boe-following-the-eu-referendum-result',
    ],
    [
      12,
      'The UK releases its July Financial Stability Report.',
      boe + 'financial-stability-report/2016/july-2016',
    ],
  ],
  [
    [-12, 'The Fed cuts its target range by 50 bp.', fed + 'monetary20200303a.htm'],
    [8, 'The Fed expands support for market functioning.', fed + 'monetary20200323a.htm'],
  ],
  [
    [
      5,
      'Powell outlines a faster path to neutral rates.',
      'https://www.federalreserve.gov/newsevents/speech/powell20220321a.htm',
    ],
    [21, 'The Fed releases the March meeting minutes.', fed + 'monetary20220406a.htm'],
  ],
  [
    [2, 'The Fed announces the Bank Term Funding Program.', fed + 'monetary20230312a.htm'],
    [12, 'The FOMC raises its target range by 25 bp.', fed + 'monetary20230322a.htm'],
  ],
  [
    [
      -5,
      'The Bank of Japan adjusts its policy rate.',
      'https://www.boj.or.jp/en/mopo/mpmsche_minu/minu_2024/g240731.htm',
    ],
    [
      -3,
      'US July jobs report shows unemployment rising to 4.3%.',
      'https://www.bls.gov/news.release/archives/empsit_08022024.htm',
    ],
  ],
]
export function timeline(id: number, news: string, url: string) {
  const entries: News[] = [[0, news, url], ...related[id]]
  return entries.sort((a, b) => a[0] - b[0])
}
