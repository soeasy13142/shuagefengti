// components/tool-help-panel/tool-help-panel.js
Component({
  properties: {
    content: { type: Array, value: [] },
    activeMode: { type: String, value: '' },
    visible: { type: Boolean, value: false }
  },

  observers: {
    'content, activeMode': function() {
      this._onModeChange();
    }
  },

  data: {
    currentContent: null,
    expansionOpen: false,
    animClass: ''
  },

  methods: {
    _clearTimers() {
      if (this._fadeOutTimer) { clearTimeout(this._fadeOutTimer); this._fadeOutTimer = null; }
      if (this._fadeInTimer) { clearTimeout(this._fadeInTimer); this._fadeInTimer = null; }
    },

    _onModeChange() {
      const match = (this.data.content || []).find(c => c.mode === this.data.activeMode);
      const newContent = match || null;
      if (newContent !== this.data.currentContent) {
        this._clearTimers();
        this.setData({ animClass: 'fade-out' });
        this._fadeOutTimer = setTimeout(() => {
          this._fadeOutTimer = null;
          this.setData({ currentContent: newContent, expansionOpen: false, animClass: 'fade-in' });
          this._fadeInTimer = setTimeout(() => {
            this._fadeInTimer = null;
            this.setData({ animClass: '' });
          }, 150);
        }, 150);
      }
    },

    onTriggerTap() {
      const newVisible = !this.data.visible;
      this.setData({ visible: newVisible });
      this.triggerEvent('toggle', { visible: newVisible });
    },

    onToggleExpansion() {
      this.setData({ expansionOpen: !this.data.expansionOpen });
    },

    onMaskTap() {
      if (this.data.visible) {
        this.setData({ visible: false, expansionOpen: false });
        this.triggerEvent('toggle', { visible: false });
        this.triggerEvent('close');
      }
    },

    noop() {}
  },

  lifetimes: {
    attached() {
      this._onModeChange();
    },
    detached() {
      this._clearTimers();
    }
  }
});
