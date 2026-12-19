/* Designed by Claude: adds the new look to the Style list and makes it the first look people see.
   Anyone who has already picked a style keeps it. */
(function(){
 if(typeof THEMES==="undefined"||typeof applyTheme!=="function")return;
 THEMES.unshift(["claude","Designed by Claude","Warm paper, clear type, red accents. New in this release."]);
 var saved=null;try{saved=localStorage.getItem("asc-theme")}catch(e){}
 if(!saved){try{localStorage.setItem("asc-theme","claude")}catch(e){}applyTheme("claude");try{render()}catch(e){}}
})();
