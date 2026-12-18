# Field service: what a one-truck tradesperson needs

Three readings, taken 17 December 2026, of lawn care, cleaning, pressure washing, handyman, detailing and similar one-person trades. [brief.md](brief.md) is what each reader was given.

| File | Question | Sample |
| --- | --- | --- |
| [sellers.txt](sellers.txt), `sellers.json` | Who sells them software, what is free, what is asked for first | 31 companies and free tools, from their own pages |
| [searches.txt](searches.txt), `searches.json` | What they type into Google at each step of a job | 7,048 suggestions from 48 plain openings, 2,212 of them about work or customers |
| [voices.txt](voices.txt), `voices.json` | What they say they struggle with beyond the price | 72 Reddit posts read in full, 20 of them by tradespeople |

## What they show

- What is sold and what is asked do not line up. Sellers cover scheduling, routes, invoices and payment, all behind an account. In plain searches scheduling and routes do not appear, and invoicing and getting paid appear only in general wording. Tradespeople ask about finding customers (435 searches), how long a job takes by size and machine (299), quoting (239) and starting the business (756).
- "How long does it take to mow an acre with a zero turn" is a pricing question asked as a time question. Nothing found answers it from the person's own machine and ground.
- Pricing a job from your own costs is the weakest step among the sellers. The open calculators use made-up rates and end in a trial button. Others hold the result for an email.
- Past the price, every step needs an account. Free plans exist (Yardbook, LawnPro up to 25 customers, ServiceM8 up to 30 jobs a month) and get withdrawn: Joist ended its free plan in 2026.
- In their own words the trouble is getting paid, extra work agreed on site with no price, and pricing after the work is done.
- The most common post in those communities is a customer holding one bare total and asking whether it is fair (22 of 72). A quote that shows its parts answers both sides.
- 14 of the 72 posts were people building software for these trades. Pricing by message, invoicing and change orders are already crowded with them.
- 14 of the 2,212 relevant searches say software, app, template or spreadsheet. None says calculator.

## How far to trust it

- Searches were sorted into steps by word rules, not by hand. Suggestions carry no counts. The reader chose the 48 openings, and they favoured starting a business.
- The Reddit archive timed out on 24 of 100 community and word pairs. The words client, schedule, contract and deposit were never reached. 20 first-hand posts is a thin sample.
- Yardbook's site refused automated reading, so its details come from reviews.
- Sellers' prices are as their pages showed them on the day.

`searches/` holds the scripts that collected and sorted the suggestions.
