document.addEventListener('DOMContentLoaded', function () {
    // Common Chart Options
    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
            }
        }
    };

    // 1. Performance Overview Chart (Line Chart) - Keep existing logic
    const performanceCanvas = document.getElementById('customerPerformanceChart');
    if (performanceCanvas) new Chart(performanceCanvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: ['2026/07', '2026/08', '2026/09', '2026/10', '2026/11', '2026/12'],
            datasets: [
                { label: 'العروض', data: [0, 0, 0, 0, 0, 1], borderColor: '#397D86', backgroundColor: 'transparent', borderWidth: 2, tension: 0.4, pointBackgroundColor: '#397D86', pointRadius: 3.5 },
                { label: 'الاستشارات', data: [0, 0, 0, 0, 0, 0], borderColor: '#F59E0B', backgroundColor: 'transparent', borderWidth: 2, tension: 0.4, pointBackgroundColor: '#F59E0B', pointRadius: 3.5 },
                { label: 'دراسات التسعير', data: [0, 0, 0, 0, 0, 1], borderColor: '#0c2030', backgroundColor: 'transparent', borderWidth: 2, tension: 0.4, pointBackgroundColor: '#0c2030', pointRadius: 3.5 }
            ]
        },
        options: {
            ...commonOptions,
            layout: { padding: { left: window.innerWidth < 768 ? 40 : 24, right: 8, top: 8 } },
            scales: {
                y: {
                    position: 'right',
                    beginAtZero: true,
                    suggestedMax: 4,
                    grid: {
                        borderDash: [5, 5],
                        drawBorder: false
                    },
                    ticks: {
                        stepSize: 1, precision: 0
                    }
                },
                x: {
                    reverse: true,
                    grid: {
                        display: false
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    align: 'center',
                    rtl: true,
                    labels: {
                        usePointStyle: true,
                        boxWidth: 20,
                        padding: 20,
                        font: {
                            family: 'Expo Arabic',
                            size: 10
                        },
                        generateLabels: (chart) =>
                            chart.data.datasets.map((dataset, i) => ({
                                text: dataset.label,
                                fillStyle: dataset.borderColor,
                                strokeStyle: dataset.borderColor,
                                hidden: !chart.isDatasetVisible(i),
                                index: i,
                                pointStyle: 'line',
                                padding: 16   // 👈 SPACE between bullet and text
                            }))
                    }
                }

            }
        }
    });

    // --- Dynamic Chart Rendering Logic ---

    // Animation Config (Standard)
    const animationConfig = {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
        animateGradually: {
            enabled: true,
            delay: 150
        },
        dynamicAnimation: {
            enabled: true,
            speed: 350
        }
    };

    // Chart Configuration Objects 
    // We define them as functions or objects to be reused

    function getRateOptions() {
        return {
            series: [0, 1, 0],
            labels: ['قيد المراجعة', 'تمت الموافقة', 'مرفوضة'],
            chart: {
                type: 'pie',
                height: 250,
                fontFamily: 'Inter, Tajawal, sans-serif',
                animations: animationConfig,
                toolbar: { show: false }
            },
            colors: ['#F7A62C', '#6AB8C2', '#F55960'],
            dataLabels: {
                enabled: true,
                style: {
                    fontSize: '12px',
                    fontFamily: 'Inter, Tajawal, sans-serif',
                    fontWeight: 600,
                },
                dropShadow: { enabled: false },
            },
            plotOptions: {
                pie: {
                    dataLabels: {
                        offset: -5,
                    }
                }
            },
            legend: {
                show: true,
                position: 'bottom',
                horizontalAlign: 'center',
                fontSize: '14px',
                fontFamily: 'Inter, Tajawal, sans-serif',
                markers: {
                    width: 10,
                    height: 10,
                    radius: 12,
                },
                itemMargin: {
                    horizontal: 10,
                    vertical: 5
                }
            },
            stroke: { show: true, width: 2, colors: ['#fff'] }
        };
    }

    function getTypesOptions() {
        return {
            series: [1, 0],
            labels: ['العروض', 'الاستشارات'],
            chart: {
                type: 'donut',
                height: 250,
                fontFamily: 'Inter, Tajawal, sans-serif',
                animations: animationConfig,
                toolbar: { show: false }
            },
            colors: ['#397D86', '#6bafb8'],
            dataLabels: {
                enabled: true,
                style: {
                    fontSize: '10px',
                    fontFamily: 'Inter, Tajawal, sans-serif',
                    fontWeight: 500,
                },
                dropShadow: { enabled: false }
            },
            plotOptions: {
                pie: {
                    donut: {
                        size: '60%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'الإجمالي',
                                fontSize: '14px',
                                fontFamily: 'Inter, Tajawal, sans-serif',
                                color: '#6F6F6F'
                            }
                        }
                    }
                }
            },
            legend: {
                show: true,
                position: 'bottom',
                horizontalAlign: 'center',
                fontSize: '14px',
                fontFamily: 'Inter, Tajawal, sans-serif',
                markers: {
                    width: 10,
                    height: 10,
                    radius: 12,
                },
                itemMargin: {
                    horizontal: 10,
                    vertical: 5
                }
            },
            stroke: { show: true, width: 2, colors: ['#fff'] }
        };
    }

    // Chart Instances
    let rateChart = null;
    let typesChart = null;

    // Intersection Observer to Render/Destroy
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.6 // 60% visibility
    };

    const chartObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const isVisible = entry.isIntersecting;
            const id = entry.target.id;

            if (isVisible) {
                if (id === 'customerStatesChart' && !rateChart) {
                    rateChart = new ApexCharts(document.querySelector("#customerStatesChart"), getRateOptions());
                    rateChart.render();
                    chartObserver.unobserve(entry.target);
                } else if (id === 'customerTypesChart' && !typesChart) {
                    typesChart = new ApexCharts(document.querySelector("#customerTypesChart"), getTypesOptions());
                    typesChart.render();
                    chartObserver.unobserve(entry.target);
                }
            }
        });
    }, observerOptions);

    // Start Observing
    const rateContainer = document.querySelector("#customerStatesChart");
    const typesContainer = document.querySelector("#customerTypesChart");
    if (rateContainer) chartObserver.observe(rateContainer);
    if (typesContainer) chartObserver.observe(typesContainer);

    // --- Progress Bar Animation Logic ---
    const progressObserverOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.2
    };

    const progressObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const bar = entry.target;
                const value = bar.getAttribute('aria-valuenow');
                bar.style.width = value + '%';
                // Stop observing after the first animation
                progressObserver.unobserve(entry.target);
            }
        });
    }, progressObserverOptions);

    document.querySelectorAll('.progress-bar').forEach(bar => {
        progressObserver.observe(bar);
    });

});
