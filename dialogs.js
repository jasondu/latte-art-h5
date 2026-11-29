function showDialog(dialog){
  if(dialog.open)return;
  dialog.showModal();
  // Commit the initial style before transitioning the panel and its backdrop.
  dialog.getBoundingClientRect();
  dialog.classList.add('is-visible');
}

async function closeDialog(dialog){
  if(!dialog.open || !dialog.classList.contains('is-visible'))return false;
  dialog.classList.remove('is-visible');
  await Promise.allSettled(dialog.getAnimations().map(animation=>animation.finished));
  dialog.close();
  return true;
}

for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    closeDialog(dialog);
  });
}
