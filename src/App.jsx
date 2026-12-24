const stats = useMemo(() => {
    const confirmedDeposits = deposits.filter((d) => d.status === 'confirmed');
    const pendingDeposits = deposits.filter((d) => d.status === 'pending');

    const confirmedSum = confirmedDeposits.reduce((s, d) => s + Number(d.amount || 0), 0);
    const pendingSum = pendingDeposits.reduce((s, d) => s + Number(d.amount || 0), 0);

    const computedProfit = confirmedDeposits.reduce((sum, d) => {
      const plan = plans.find((p) => p.id === d.plan_id);
      const roi = plan ? Number(plan.roi_percent) : 10;
      return sum + (Number(d.amount) * roi) / 100;
    }, 0);

    // Deduct all non-rejected withdrawals (rejected ones are automatically refunded)
    const withdrawnSum = withdrawals
      .filter((w) => w.status !== 'rejected')
      .reduce((s, w) => s + Number(w.amount || 0), 0);

    const baseBalance = Math.max(Number(user?.balance || 0), confirmedSum);
    const totalProfit = Math.max(Number(user?.total_profit || 0), computedProfit);
    const totalBalance = Math.max(0, baseBalance + totalProfit - withdrawnSum);

    return {
      totalBalance,
      activeInvestments: confirmedSum,
      activeCount: confirmedDeposits.length,
      totalProfit,
      pendingAmount: pendingSum,
      pendingCount: pendingDeposits.length,
      withdrawnAmount: withdrawnSum,
    };
  }, [deposits, withdrawals, plans, user]);
