<script>
  const button = document.getElementById('cartButton');
  const modal = document.getElementById('contactsModal');
  const closeBtn = document.querySelector('.close-modal');

  button.onclick = function() { modal.style.display = 'block'; }
  closeBtn.onclick = function() { modal.style.display = 'none'; }
  window.onclick = function(event) {
    if (event.target == modal) { modal.style.display = 'none'; }
  }
</script>