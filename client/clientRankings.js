
addRanking = () =>
{

}

// check if the html is loaded
document.addEventListener('DOMContentLoaded', () => {

    const rank = document.getElementById("list");

    for (i = 0; i < 12; i++)
    {
        const child = document.createElement('div');
        child.id = 'rank_entry';
        rank.appendChild(child);
    }

});