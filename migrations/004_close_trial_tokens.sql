delete from sessions
where voucher_id in (select id from vouchers where batch_id = 'batch_seed');

delete from sales
where voucher_id in (select id from vouchers where batch_id = 'batch_seed');

delete from vouchers where batch_id = 'batch_seed';

delete from voucher_batches where id = 'batch_seed';

create unique index if not exists staff_single_owner_idx on staff ((role)) where role = 'owner';
