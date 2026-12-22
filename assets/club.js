/* The Meditation Club's enrolment window.

   From 22 Dec 2026 Devika opens payment for the club only on the 1st and
   2nd of each month (India time) and deactivates the Razorpay pages the
   rest of the month. So on every other day, each Meditation Club payment
   button (Monthly and Gift a month) becomes a WhatsApp message to her,
   with her email offered alongside, and on the 1st and 2nd it goes back to
   its Razorpay link by itself. Nothing needs changing here month to month.

   The Razorpay links stay written in the HTML and in assets/data.js as
   usual (golden rule 1); this file only decides, by date, whether to show
   them. If the days ever change, change CLUB.days and the wording in
   clubNote(). Loaded by index.html, offering.html, meditation-club.html and
   gift-meditation.html. */
var CLUB={
  days:[1,2],
  whatsapp:'919324452512',
  email:'info@drddevikakamat.com'
};

var CLUB_MONTHS=['January','February','March','April','May','June','July',
  'August','September','October','November','December'];

/* India is UTC+5.30 all year, so shift the clock and read the UTC fields:
   the result is the date in India wherever the visitor is. */
function clubToday(){ return new Date(Date.now()+330*60000); }

function clubOpen(){
  return CLUB.days.indexOf(clubToday().getUTCDate())>=0;
}

/* "1 January": the next opening day, or today's month while open. */
function clubWhen(){
  var d=clubToday(), m=d.getUTCMonth();
  if(!clubOpen()) m=(m+1)%12;
  return {opens:CLUB.days[0]+' '+CLUB_MONTHS[m], closes:CLUB.days[CLUB.days.length-1]+' '+CLUB_MONTHS[m]};
}

function clubWhatsApp(kind){
  var text=kind==='gift'
    ? 'Hi Dr Devika, I would like to gift a month of The Meditation Club. Please send me the link when enrolment opens.'
    : 'Hi Dr Devika, I would like to join The Meditation Club. Please send me the link when enrolment opens.';
  return 'https://wa.me/'+CLUB.whatsapp+'?text='+encodeURIComponent(text);
}

function clubLabel(kind){
  return kind==='gift' ? 'Message me to gift' : 'Message me to join';
}

/* One line, as HTML, for under the buttons. */
function clubNote(){
  var w=clubWhen();
  if(clubOpen()) return 'Enrolment is open now, until the end of '+w.closes+'.';
  return 'Enrolment opens on the 1st and 2nd of every month. The next is '+w.opens+
    '. Message me on WhatsApp, or email <a href="mailto:'+CLUB.email+'" style="color:inherit">'+
    CLUB.email+'</a>, and I will send you the link.';
}

/* For the hand-built pages: every a[data-club] holds its Razorpay link in
   the HTML; on a closed day it is pointed at WhatsApp instead. data-club
   is "join" or "gift". [data-club-note] gets the line above, and
   [data-club-open-only] (e.g. "after payment, wait on the page") is
   hidden while closed. */
function wireClub(){
  var open=clubOpen();
  document.querySelectorAll('a[data-club]').forEach(function(a){
    if(open) return;
    a.href=clubWhatsApp(a.getAttribute('data-club'));
    a.target='_blank'; a.rel='noopener';
    var s=a.querySelector('span'); if(s) s.textContent=clubLabel(a.getAttribute('data-club'));
  });
  document.querySelectorAll('[data-club-note]').forEach(function(p){ p.innerHTML=clubNote(); });
  document.querySelectorAll('[data-club-open-only]').forEach(function(el){ el.hidden=!open; });
}
