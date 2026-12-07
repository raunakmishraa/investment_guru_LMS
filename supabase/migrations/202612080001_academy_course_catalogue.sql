-- Investment Guru Academy catalogue: course metadata, delivery format and seed courses.
-- Safe to apply after the initial LMS, payment and public-catalogue migrations.

alter table public.courses
  add column if not exists course_number text,
  add column if not exists tag text,
  add column if not exists level text,
  add column if not exists duration text,
  add column if not exists full_description text,
  add column if not exists features jsonb not null default '[]'::jsonb,
  add column if not exists key_features jsonb not null default '[]'::jsonb,
  add column if not exists delivery_modes text[] not null default array['online','classroom']::text[],
  add column if not exists featured boolean not null default false,
  add column if not exists availability_status text not null default 'available',
  add column if not exists currency_code text not null default 'NPR';

alter table public.enrollments
  add column if not exists delivery_mode text not null default 'online';

alter table public.payment_submissions
  add column if not exists delivery_mode text not null default 'online';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'courses_availability_status_check') then
    alter table public.courses add constraint courses_availability_status_check
      check (availability_status in ('available','coming_soon'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'courses_delivery_modes_check') then
    alter table public.courses add constraint courses_delivery_modes_check
      check (cardinality(delivery_modes) > 0 and delivery_modes <@ array['online','classroom']::text[]);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'enrollments_delivery_mode_check') then
    alter table public.enrollments add constraint enrollments_delivery_mode_check
      check (delivery_mode in ('online','classroom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'payment_submissions_delivery_mode_check') then
    alter table public.payment_submissions add constraint payment_submissions_delivery_mode_check
      check (delivery_mode in ('online','classroom'));
  end if;
end $$;

-- Prices and course copy below are sourced from the existing Investment Guru public website.
-- A single published fee is used for either learning format until the academy sets format-specific fees.
insert into public.courses
  (slug,title,description,full_description,course_number,tag,level,duration,price,currency_code,
   is_free,status,published_at,features,key_features,delivery_modes,featured,availability_status)
values
('ig-basic-share-market',
 'IG Basic Share Market (Zero to Hero)',
 'For beginners who want to learn about the Share Market from zero.',
 'This course is designed for beginners who want to learn about the Share Market from zero. It covers everything from the basic understanding of NEPSE to buying and selling shares. The topics are explained in a simple, practical, and easy-to-understand way.',
 '01','BEGINNER','Beginner','8 Weeks',3000,'NPR',false,'published',now(),
 '["Basic introduction to the Share Market and NEPSE","Understanding IPO, FPO, Dividend, Right Share, and Bonus Share","How to use DEMAT, Mero Share, and TMS","How to Buy and Sell Shares through a broker account","Basic knowledge of Fundamental Analysis","Basic knowledge of Technical Analysis","Understanding Market Risks and Risk Management"]'::jsonb,
 '["Diversified Investments","Risk Assessment","Regular Rebalancing"]'::jsonb,
 array['online','classroom']::text[],true,'available'),
('ig-basic-to-advance',
 'IG Basic to Advance (Fundamental Analysis, Technical Analysis & The Strategy)',
 'From basic to advanced level in a simple and practical way.',
 'This course is designed to help you to understand the share market from basic to advanced level in a simple and practical way. You will learn how to analyze stocks, understand market trends, identify good investment opportunities, and make better buy and sell decisions using both fundamental and technical analysis.',
 '02','BEGINNER','Beginner','6 weeks',10000,'NPR',false,'published',now(),
 '["Learn how to choose short term and long term stocks that have the potential to grow significantly over time","Understand the basics of the stock market, even if you are a complete beginner","Learn how to analyze stocks using both technical charts and fundamentals analysis","Learn how to build a balanced stock portfolio and manage it effectively","Understanding when the market is strongly rising (Bull market) or falling (Bear Market)","Learn strategies of entry and exit points for buying and selling shares","Learn how to identify signs of strong participation by large or institutional investors in stocks (broker analysis)","Understand the power of compounding and how long-term investments can potentially grow over time"]'::jsonb,
 '["Risk Analysis","Insurance Planning","Emergency Funds"]'::jsonb,
 array['online','classroom']::text[],false,'available'),
('advance-smart-money-concept-ict',
 'Advance Smart Money Concept / Inner Circle Trading (SMC /ICT)',
 'In-depth understanding of Smart Money Concepts and institutional market participation.',
 'This course provides an in depth understanding of Smart Money Concepts (SMC) and explains how institutional players participate in the financial market and how their activities influence price movements. From the basics of market structure to modern trading techniques, the course focuses on practical learning. Through the example of real market scenario, chart analysis, and chart drills, participants will learn how to understand price movements, identify liquidity zones, and apply SMC strategies in market. The goal of this course is not only to teach SMC strategies but also to help traders to analyze the market systematically and make clear, more disciplined, and strategic trading decisions.',
 '03','INTERMEDIATE','Intermediate','10 weeks',15000,'NPR',false,'published',now(),
 '["Understand the key concepts and strategies of Smart Money Concepts (SMC)","Identify and use important reference points used by institutional traders","Learn to analyze Market Structure using a Top Down Approach","Use SMC tools to apply advanced trading strategies","Develop a better understanding of Trading Psychology and Risk Management","Understand Price Movement and Liquidity to make more structured trading decisions","Learn how institutional trading techniques can influence market behavior","Develop the ability to study Market Dynamics and Price Action more effectively"]'::jsonb,
 '["Tax Planning","Deduction Strategies","Compliance Support"]'::jsonb,
 array['online','classroom']::text[],false,'available'),
('intraday-trading',
 'Intraday Trading (Coming Soon)',
 'Intraday Trading means process of buying and selling shares within the same trading day.',
 'Intraday Trading means process of buying and selling shares within the same trading day. In Intraday trading, traders close their positions before the market closes. The main objective is to take advantage of short-term price movements to generate potential profits.',
 '04','COMING SOON','Intermediate',null,0,'NPR',false,'published',now(),
 '["Short-Term Trading: Shares are bought and sold within the same trading day","Focus on Price Movement: Traders look for opportunities from short-term price fluctuations","Market Analysis: Charts, trends, support and resistance, volume, and other technical indicators are used to analysed the market","Entry & Exit Planning: The price at which to enter and exit a trade is planned in advance","Stop Loss: A stop-loss is used to control and limit potential losses","Risk Management: Managing how much risk to take on each trade is given high priority","Timing: Identifying the right time to enter and exit the market is very important","Quality Over Quantity: Instead of taking too many trades, traders focus on high-quality trading opportunities","Same-Day Position Closing: Intraday positions are generally closed before the market closes on the same trading day","Systematic Trading: Short-term market movements are treated as opportunities, while trading is conducted systematically with proper risk management"]'::jsonb,
 '[]'::jsonb,array['online','classroom']::text[],false,'coming_soon')
on conflict (slug) do update set
  title=excluded.title,
  description=excluded.description,
  full_description=excluded.full_description,
  course_number=excluded.course_number,
  tag=excluded.tag,
  level=excluded.level,
  duration=excluded.duration,
  price=excluded.price,
  currency_code=excluded.currency_code,
  is_free=excluded.is_free,
  status=excluded.status,
  published_at=coalesce(public.courses.published_at,excluded.published_at),
  features=excluded.features,
  key_features=excluded.key_features,
  delivery_modes=excluded.delivery_modes,
  featured=excluded.featured,
  availability_status=excluded.availability_status;
