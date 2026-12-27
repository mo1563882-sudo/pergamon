(function ($, api) {
  'use strict';
  api.controlConstructor.pv_builder = api.Control.extend({
    ready: function () {
      var control = this, root = control.container.find('.pv-builder'), lists = root.find('ul');
      lists.sortable({
        connectWith: lists,
        update: function () {
          var value = {};
          root.find('ul[data-zone]').each(function () {
            value[$(this).data('zone')] = $(this).children('li').map(function () {
              return $(this).data('el');
            }).get();
          });
          control.setting.set(JSON.stringify(value));
        }
      });
    }
  });
})(jQuery, wp.customize);
