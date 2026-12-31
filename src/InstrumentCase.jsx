import React,{useId} from 'react';

/* Original vector case silhouettes. No readings, labels, or controls are
   simulated. The case is decorative and lies beneath the real workspace. */
const outline='M46 10H954L990 46V674L954 710H46L10 674V46Z';
const blade='M66 13 953 7 990 31 977 126 971 672 912 710 36 713 8 683 22 591 21 55Z';
const crystal='M83 8H922L990 72 982 652 910 710H74L10 652 18 80Z';
const scroll='M55 25Q160 10 500 18T945 25L955 695Q840 712 500 704T45 695Z';
const profiles={
 transit:'M22 38H978M22 682H978M60 12V40M940 12V40',
 tactical:'M20 80H35V25H110M890 25H965V80M20 640H35V695H110M890 695H965V640',
 street:'M20 65H30V30H145M855 690H970V655H980',
 mechanical:'M26 45H974M26 675H974M48 15V705M952 15V705',
 arcade:'M18 86 58 26H942L982 86M18 634 58 694H942L982 634',
 amber:'M50 24H950M50 696H950M18 100V620M982 100V620',
 runeglass:'M24 100Q46 22 120 24M880 24Q954 22 976 100M24 620Q46 698 120 696M880 696Q954 698 976 620',
 infinity:'M20 75Q80 10 165 22M835 698Q920 710 980 645M20 645Q80 710 165 698M835 22Q920 10 980 75',
 storm:'M20 95 105 25 170 36M830 684 895 695 980 625',
 iris:'M22 86Q62 30 152 23M848 697Q938 690 978 634M22 634Q62 690 152 697M848 23Q938 30 978 86',
};
export function InstrumentCase({look}){
 const id='case-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const steel=id+'-steel',edge=id+'-edge',rod=id+'-rod';
 const shape=look==='eclipse'?blade:look==='crystal'?crystal:look==='scroll'?scroll:outline;
 return <svg className="instrument-case-art" data-case-world={look} viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id={steel} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--case-housing)"/><stop offset=".48" stopColor="var(--case-core)"/><stop offset="1" stopColor="var(--case-housing)"/></linearGradient>
   <linearGradient id={edge} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--world-shine)"/><stop offset=".21" stopColor="var(--case-dark-edge)"/><stop offset=".44" stopColor="var(--world-metal)"/><stop offset=".65" stopColor="var(--case-dark-edge)"/><stop offset="1" stopColor="var(--world-shine)"/></linearGradient>
   <linearGradient id={rod} x1="0" x2="1" y1="0" y2="0"><stop stopColor="#392011"/><stop offset=".19" stopColor="#80502c"/><stop offset=".36" stopColor="#f3c98a"/><stop offset=".52" stopColor="#906031"/><stop offset=".77" stopColor="#c08a4c"/><stop offset="1" stopColor="#432517"/></linearGradient>
  </defs>
  <path d={shape} fill={'url(#'+steel+')'} stroke={'url(#'+edge+')'} strokeWidth="3" vectorEffect="non-scaling-stroke"/>
  {look==='eclipse'?<>
   <g fill={'url(#'+edge+')'} stroke="var(--case-dark-edge)" strokeWidth="1.1" vectorEffect="non-scaling-stroke"><path d="M66 13 286 11 224 18 97 27 21 105 21 55Z"/><path d="M953 7 990 31 977 126 959 83 964 35 826 15Z"/><path d="M8 683 22 591 38 637 31 680 168 706 36 713Z"/><path d="M912 710 668 712 774 704 891 691 971 616 971 672Z"/></g>
   <g fill="none" stroke="var(--world-shine)" strokeWidth=".85" opacity=".66" vectorEffect="non-scaling-stroke"><path d="M31 71 74 22 204 18M41 697 134 705M855 14 947 15 976 33M831 704 908 700 957 662"/></g>
   <g fill="none" stroke="#e64a60" strokeWidth="2" vectorEffect="non-scaling-stroke" className="case-light-trace"><path d="M31 83 93 18 274 11M729 710 902 702 970 639"/><path d="M15 662 27 611M976 108 989 42"/></g>
   <path d="M46 57 92 29 180 24M820 696 893 690 946 658" fill="none" stroke="var(--world-shine)" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
  </>:look==='crystal'?<>
   <g stroke="var(--world-shine)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill={'url(#'+edge+')'} fillOpacity=".65"><path d="M83 8 162 10 44 71 10 163 18 80Z"/><path d="M922 8 990 72 985 168 954 84 854 12Z"/><path d="M10 652 16 570 45 641 142 707 74 710Z"/><path d="M910 710 830 707 956 643 982 551 982 652Z"/></g>
   <g fill="none" stroke="#c8f0ff" strokeWidth="2" vectorEffect="non-scaling-stroke" className="case-light-trace"><path d="M83 10H922L988 75 980 650 910 708H75L12 650 20 82Z"/><path d="M50 50 83 10 143 11M857 709 910 708 955 663"/></g>
   <g fill="#c0eaff" fillOpacity=".18"><path d="m20 80 21-30 8 57-30 83Z"/><path d="m980 650-21 22-10-53 31-82Z"/></g>
  </>:look==='scroll'?<>
   <g fill="var(--case-dark-edge)" stroke="#8e5f35" strokeWidth="1" vectorEffect="non-scaling-stroke"><path d="M34 38 50 35 49 684 34 682Z"/><path d="M966 38 950 35 951 684 966 682Z"/></g>
   <g fill={'url(#'+rod+')'} stroke="#a1723a" strokeWidth=".8" vectorEffect="non-scaling-stroke"><path d="M34 19Q27 19 27 31L28 689Q28 701 35 701L44 690V32Z"/><path d="M966 19Q973 19 973 31L972 689Q972 701 965 701L956 690V32Z"/><rect x="26" y="17" width="19" height="20" rx="5"/><rect x="26" y="683" width="19" height="20" rx="5"/><rect x="955" y="17" width="19" height="20" rx="5"/><rect x="955" y="683" width="19" height="20" rx="5"/></g>
   <g fill="none" stroke="#ecc180" strokeWidth="1.3" vectorEffect="non-scaling-stroke"><path d="M33 51V668M39 58V659"/><path d="M967 51V668M961 58V659"/><path d="M67 27Q300 12 500 20T933 27M67 693Q300 708 500 700T933 693"/></g>
   <path d="M76 34Q126 23 152 37T214 35M786 681Q844 693 876 678T924 682" fill="none" stroke="#f8be6c" strokeWidth="2" vectorEffect="non-scaling-stroke" className="case-light-trace"/>
  </>:<>
   <path d={profiles[look]||profiles.transit} fill="none" stroke={'url(#'+edge+')'} strokeWidth="3" vectorEffect="non-scaling-stroke"/>
   <path d="M46 13H954M46 707H954" fill="none" stroke="var(--world-shine)" strokeWidth="1" vectorEffect="non-scaling-stroke" className="case-light-trace"/>
  </>}
  <g className="case-material-glint" fill="none" stroke="var(--world-shine)" strokeWidth="1.1" strokeLinecap="round" vectorEffect="non-scaling-stroke">
   <path d="M116 17 289 17M711 703 872 703"/>
  </g>
 </svg>
}
