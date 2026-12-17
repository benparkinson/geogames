-- The days whose usage email has been claimed, so that only one instance sends each (deploys
-- overlap). Dates only: no user data. A failed send deletes its claim so it can be retried.
create table usage_report (
    report_date date primary key
);
