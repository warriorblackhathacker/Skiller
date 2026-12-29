
window.SkillAnalytics = {
    render: function(data) {
        const container = document.getElementById("skillAnalytics");

        if (!data.skills.length) {
            container.innerHTML = '<p class="empty-message">Add skills to see analytics.</p>';
            return;
        }

        let total = data.skills.reduce(
            (sum, skill) => sum + Number(skill.progress || 0), 0
        );

        let average = Math.round(total / data.skills.length);

        let html = `
            <h3>Overall Skill Performance</h3>
            <h2>${average}%</h2>
            <p>Average progress across ${data.skills.length} skills</p>
            <div class="progress-track">
                <div class="progress-fill" style="width:${average}%"></div>
            </div>
            <h3>Individual Performance</h3>
        `;

        data.skills.forEach(skill => {
            const progress = Math.min(100, Math.max(0, Number(skill.progress) || 0));

            html += `
                <div class="analytics-row">
                    <strong>${this.escape(skill.name)}</strong>
                    <span style="float:right">${progress}%</span>
                    <div class="progress-track">
                        <div class="progress-fill" style="width:${progress}%"></div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    },

    escape: function(value) {
        return String(value).replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
    }
};
